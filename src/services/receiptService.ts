import { invokeManageReceipt } from '@/lib/manage-receipt-client';

import { supabase } from '@/integrations/supabase/client';
import { Receipt, ReceiptItem } from '@/contexts/ReceiptsContext';

const STATEMENT_PAGE_SIZE = 500;

export type CustomerBill = CustomerStatementReceipt & {
  time: string | null;
  customer_id: string | null;
  due_amount: number;
  due_date: string | null;
};

export interface CustomerStatementReceipt {
  id: string;
  date: string;
  total_amount: number;
  paid_amount: number | null;
  payments: { amount: number; payment_method: string; created_at: string }[];
}

// Extract the real error message from a FunctionsHttpError by reading its response body.
// supabase.functions.invoke() doesn't surface the JSON `{ error }` payload for non-2xx
// responses by default — only the generic "Edge Function returned a non-2xx status code".
async function extractEdgeError(error: any, fallback = 'Request failed'): Promise<Error> {
  let msg = error?.message || fallback;
  try {
    const ctx = error?.context;
    if (ctx && typeof ctx.json === 'function') {
      const body = await ctx.json();
      if (body?.error) msg = body.error;
    } else if (ctx && typeof ctx.text === 'function') {
      const text = await ctx.text();
      if (text) {
        try { msg = JSON.parse(text)?.error || text; } catch { msg = text; }
      }
    }
  } catch {
    // ignore parse failures, keep fallback msg
  }
  return new Error(msg);
}


export const receiptService = {
  async getBillBalance(customerId: string, receiptId: string) {
    let previousCents = 0;
    for (let offset = 0; ; offset += STATEMENT_PAGE_SIZE) {
      const { data, error } = await supabase.from('receipts')
        .select('id, due_amount')
        .eq('customer_id', customerId)
        .eq('type', 'sales')
        .order('date')
        .order('created_at')
        .order('id')
        .range(offset, offset + STATEMENT_PAGE_SIZE - 1);
      if (error) throw error;
      for (const bill of data) {
        if (bill.id === receiptId) {
          return { previousDue: previousCents / 100, due_amount: Number(bill.due_amount) };
        }
        previousCents += Math.round(Number(bill.due_amount) * 100);
      }
      if (data.length < STATEMENT_PAGE_SIZE) throw new Error('Bill missing from customer history');
    }
  },

  async getCustomerStatementReceipts(customerId?: string): Promise<CustomerBill[]> {
    const receipts: CustomerBill[] = [];
    for (let offset = 0; ; offset += STATEMENT_PAGE_SIZE) {
      const query = supabase
        .from('receipts')
        .select('id, customer_id, due_amount, due_date, date, time, total_amount, paid_amount, payments(amount, payment_method, created_at)');
      if (customerId) query.eq('customer_id', customerId);
      else query.not('customer_id', 'is', null);
      const { data, error } = await query
        .eq('type', 'sales')
        .eq('payments.payment_type', 'in')
        .order('date')
        .order('created_at')
        .order('id')
        .order('id', { referencedTable: 'payments' })
        .limit(STATEMENT_PAGE_SIZE, { referencedTable: 'payments' })
        .range(offset, offset + STATEMENT_PAGE_SIZE - 1);

      if (error) throw error;
      for (const receipt of data) {
        // A single sale can also exceed the embedded payments page size.
        for (let from = STATEMENT_PAGE_SIZE; receipt.payments.length === from; from += STATEMENT_PAGE_SIZE) {
          const { data: remaining, error: paymentError } = await supabase
            .from('payments')
            .select('amount, payment_method, created_at')
            .eq('receipt_id', receipt.id)
            .eq('payment_type', 'in')
            .order('id')
            .range(from, from + STATEMENT_PAGE_SIZE - 1);
          if (paymentError) throw paymentError;
          receipt.payments.push(...remaining);
        }
        receipts.push(receipt);
      }
      if (data.length < STATEMENT_PAGE_SIZE) return receipts;
    }
  },

  async getReceiptsByMonth(year: number, month: number): Promise<Receipt[]> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) throw new Error('User not authenticated');

    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const endDate = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-01`;

    const { data: receiptsData, error: receiptsError } = await supabase
      .from('receipts')
      .select(`
        *,
        receipt_items (*)
      `)
      .gte('date', startDate)
      .lt('date', endDate)
      .order('created_at', { ascending: false })
      .limit(3000);

    if (receiptsError) {
      console.error('Error fetching receipts:', receiptsError);
      throw receiptsError;
    }

    return this._mapReceipts(receiptsData);
  },

  // Lightweight daily totals for reports: no item join, fully paged so no day is truncated.
  async getMonthlyDailyTotals(
    year: number,
    month: number
  ): Promise<Record<string, { totalSales: number; totalPurchases: number }>> {
    const startDate = `${year}-${String(month + 1).padStart(2, '0')}-01`;
    const nextMonth = month === 11 ? 0 : month + 1;
    const nextYear = month === 11 ? year + 1 : year;
    const endDate = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-01`;

    const totals: Record<string, { totalSales: number; totalPurchases: number }> = {};
    const PAGE = 1000;
    let from = 0;

    for (;;) {
      const { data, error } = await supabase
        .from('receipts')
        .select('date, type, total_amount')
        .gte('date', startDate)
        .lt('date', endDate)
        .order('date', { ascending: true })
        .range(from, from + PAGE - 1);

      if (error) {
        console.error('Error fetching daily totals:', error);
        throw error;
      }

      for (const row of data || []) {
        const key = row.date as string;
        if (!totals[key]) totals[key] = { totalSales: 0, totalPurchases: 0 };
        const amount = Number(row.total_amount) || 0;
        if (row.type === 'sales') totals[key].totalSales += amount;
        else if (row.type === 'purchase') totals[key].totalPurchases += amount;
      }

      if (!data || data.length < PAGE) break;
      from += PAGE;
    }

    return totals;
  },

  async getAllReceipts(): Promise<Receipt[]> {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) throw error;
    if (!session) throw new Error('User not authenticated');

    const { data: receiptsData, error: receiptsError } = await supabase
      .from('receipts')
      .select(`
        *,
        receipt_items (*)
      `)
      .order('created_at', { ascending: false })
      .limit(5000);

    if (receiptsError) {
      console.error('Error fetching receipts:', receiptsError);
      throw receiptsError;
    }

    return this._mapReceipts(receiptsData);
  },

  _mapReceipts(receiptsData: any[]): Receipt[] {
    return receiptsData.map(receipt => ({
      id: receipt.id,
      type: receipt.type as 'purchase' | 'sales' | 'adjustment' | 'increase' | 'reduce',
      totalAmount: Number(receipt.total_amount),
      date: receipt.date,
      time: receipt.time,
      customer_id: receipt.customer_id,
      supplier_id: receipt.supplier_id,
      paid_amount: Number(receipt.paid_amount || 0),
      due_amount: Number(receipt.due_amount || 0),
      due_date: receipt.due_date,
      items: receipt.receipt_items.map((item: any) => ({
        id: item.id,
        itemName: item.item_name,
        unit: item.unit ?? 'kg',
        qty: Number(item.qty),
        price: Number(item.price),
        total: Number(item.total),
        reason: item.reason
      }))
    }));
  },

  async createReceipt(receiptData: Omit<Receipt, 'id' | 'date' | 'time'>): Promise<Receipt> {
    const { data, error } = await invokeManageReceipt({
        action: 'create',
        type: receiptData.type,
        items: receiptData.items.map(item => ({
          itemName: item.itemName,
          qty: item.qty,
          price: item.price,
          total: item.total,
          reason: item.reason,
          ...(item.salePrice !== undefined ? { salePrice: item.salePrice } : {}),
        })),
        totalAmount: receiptData.totalAmount,
        customer_id: receiptData.customer_id || null,
        supplier_id: receiptData.supplier_id || null,
        paid_amount: receiptData.paid_amount || 0,
        due_amount: receiptData.due_amount || 0,
        due_date: receiptData.due_date || null,
      });

    if (error) {
      console.error('Error creating receipt:', error);
      throw await extractEdgeError(error, 'Failed to create receipt');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return data as Receipt;
  },

  async updateReceipt(id: string, receiptData: Omit<Receipt, 'id' | 'date' | 'time'>): Promise<void> {
    const { data, error } = await invokeManageReceipt({
        action: 'update',
        receipt_id: id,
        type: receiptData.type,
        items: receiptData.items.map(item => ({
          itemName: item.itemName,
          qty: item.qty,
          price: item.price,
          total: item.total,
          reason: item.reason,
          ...(item.salePrice !== undefined ? { salePrice: item.salePrice } : {}),
        })),
        totalAmount: receiptData.totalAmount,
      });

    if (error) {
      console.error('Error updating receipt:', error);
      throw await extractEdgeError(error, 'Failed to update receipt');
    }

    if (data?.error) {
      throw new Error(data.error);
    }
  },

  async deleteReceipt(id: string): Promise<void> {
    const { data, error } = await invokeManageReceipt({
        action: 'delete',
        receipt_id: id,
      });

    if (error) {
      console.error('Error deleting receipt:', error);
      throw await extractEdgeError(error, 'Failed to delete receipt');
    }

    if (data?.error) {
      throw new Error(data.error);
    }
  },

  async payDue(receiptId: string, amount: number, paymentMethod: string, note?: string): Promise<{ paid_amount: number; due_amount: number }> {
    const { data, error } = await invokeManageReceipt({
        action: 'pay_due',
        receipt_id: receiptId,
        amount,
        payment_method: paymentMethod,
        note: note || null,
      });

    if (error) {
      console.error('Error paying due:', error);
      throw await extractEdgeError(error, 'Failed to record payment');
    }

    if (data?.error) {
      throw new Error(data.error);
    }

    return data as { paid_amount: number; due_amount: number };
  }
};
