import { APP_NAME } from '@/config/branding';
import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useReceipts } from '@/contexts/ReceiptsContext';
import { Button } from '@/components/ui/button';
import { FileDown, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { buildPaymentReceiptPdf, buildPaymentStatementPdf, sharePdf } from '@/utils/paymentReceiptPdf';

interface Props {
  historyReceipts?: Array<{
    id: string;
    customer_id: string | null;
    supplier_id?: string | null;
    date: string;
    time: string | null;
    totalAmount: number;
    paid_amount: number | null;
    due_amount: number;
  }>;
  kind: 'customer' | 'supplier';
  contactId: string;
  contactName?: string;
  phone?: string | null | undefined;
}

interface Row {
  key: string;
  date: string;
  method: string;
  note: string;
  amount: number;
}

const fmtMethod = (m: string) => (m ? m.charAt(0).toUpperCase() + m.slice(1) : 'Cash');

export const PaymentHistoryTable = ({ kind, contactId, contactName = '', phone, historyReceipts }: Props) => {
  const { receipts: monthlyReceipts } = useReceipts();
  const receipts = historyReceipts ?? monthlyReceipts;
  const [payments, setPayments] = useState<any[]>([]);

  useEffect(() => {
    const col = kind === 'customer' ? 'customer_id' : 'supplier_id';
    supabase
      .from('payments')
      .select('id, receipt_id, amount, payment_method, note, created_at')
      .eq(col, contactId)
      .order('created_at', { ascending: false })
      .then(({ data }) => setPayments(data || []));
  }, [kind, contactId, receipts]);

  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    const paidLater: Record<string, number> = {};
    for (const p of payments) {
      paidLater[p.receipt_id] = (paidLater[p.receipt_id] || 0) + Number(p.amount);
      const d = new Date(p.created_at);
      out.push({
        key: p.id,
        date: `${d.toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' })} ${d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', minute: '2-digit' })}`,
        method: fmtMethod(p.payment_method),
        note: p.note || 'Due payment',
        amount: Number(p.amount),
      });
    }
    const mine = receipts.filter(r => (kind === 'customer' ? r.customer_id : r.supplier_id) === contactId);
    for (const r of mine) {
      const initial = (r.paid_amount || 0) - (paidLater[r.id] || 0);
      if (initial > 0.001) {
        out.push({
          key: `init-${r.id}`,
          date: `${r.date} ${(r.time || '').split(':').slice(0, 2).join(':')}`,
          method: 'Cash',
          note: `${kind === 'customer' ? 'Sale' : 'Purchase'} bill Rs.${r.totalAmount.toFixed(2)}`,
          amount: initial,
        });
      }
    }
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [payments, receipts, kind, contactId]);

  const total = rows.reduce((s, r) => s + r.amount, 0);
  const mine = receipts.filter(r => (kind === 'customer' ? r.customer_id : r.supplier_id) === contactId);
  const billed = mine.reduce((s, r) => s + (r.totalAmount || 0), 0);
  const due = mine.reduce((s, r) => s + (r.due_amount || 0), 0);
  const contact = { kind, name: contactName, phone };
  const isCust = kind === 'customer';

  const shareOne = async (r: Row) => {
    try {
      const { doc, fileName, number } = buildPaymentReceiptPdf(contact, r, due);
      const msg = isCust
        ? `Dear ${contactName}, we received Rs.${r.amount.toFixed(2)} (${r.method}) on ${r.date}. Receipt ${number}. Balance due: Rs.${due.toFixed(2)}. Thank you! - ${APP_NAME}`
        : `Dear ${contactName}, we paid Rs.${r.amount.toFixed(2)} (${r.method}) on ${r.date}. Voucher ${number}. - ${APP_NAME}`;
      const res = await sharePdf(doc, fileName, msg, phone);
      if (res === 'downloaded') toast.success('PDF downloaded — attach it in WhatsApp');
    } catch (e: any) { toast.error(e?.message || 'Could not create PDF'); }
  };

  const downloadOne = (r: Row) => {
    const { doc, fileName } = buildPaymentReceiptPdf(contact, r, due);
    doc.save(fileName);
  };

  const shareStatement = async () => {
    const { doc, fileName } = buildPaymentStatementPdf(contact, rows, { billed, paid: total, due });
    const msg = `Dear ${contactName}, please find your statement from ${APP_NAME}. Balance due: Rs.${due.toFixed(2)}.`;
    const res = await sharePdf(doc, fileName, msg, phone);
    if (res === 'downloaded') toast.success('PDF downloaded — attach it in WhatsApp');
  };

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2 gap-2">
        <h2 className="font-semibold text-foreground">
          {kind === 'customer' ? 'Payments Received' : 'Payments Paid'}
        </h2>
        {rows.length > 0 && (
          <Button size="sm" variant="outline" className="gap-1 h-8" onClick={shareStatement}>
            <Share2 className="h-4 w-4" /> Statement PDF
          </Button>
        )}
      </div>
      <div className="rounded-lg border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="text-left p-2">Date</th>
              <th className="text-left p-2">{kind === 'customer' ? 'Received Method' : 'Paid Method'}</th>
              <th className="text-left p-2">Notes</th>
              <th className="text-right p-2">Amount</th>
              <th className="text-right p-2">Receipt</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={5} className="p-3 text-center text-muted-foreground">No payments yet</td></tr>
            ) : rows.map(r => (
              <tr key={r.key} className="border-t">
                <td className="p-2 whitespace-nowrap">{r.date}</td>
                <td className="p-2">{r.method}</td>
                <td className="p-2 text-muted-foreground">{r.note}</td>
                <td className="p-2 text-right font-medium">Rs. {r.amount.toFixed(2)}</td>
                <td className="p-2 text-right whitespace-nowrap">
                  <Button size="icon" variant="ghost" className="h-7 w-7" title="Download PDF" onClick={() => downloadOne(r)}>
                    <FileDown className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-primary" title="Share via WhatsApp" onClick={() => shareOne(r)}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t bg-muted/30 font-semibold">
                <td colSpan={3} className="p-2">Total</td>
                <td className="p-2 text-right">Rs. {total.toFixed(2)}</td>
                <td />
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};
