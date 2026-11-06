import { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useReceipts } from '@/contexts/ReceiptsContext';

interface Props {
  kind: 'customer' | 'supplier';
  contactId: string;
}

interface Row {
  key: string;
  date: string;
  method: string;
  note: string;
  amount: number;
}

const fmtMethod = (m: string) => (m ? m.charAt(0).toUpperCase() + m.slice(1) : 'Cash');

export const PaymentHistoryTable = ({ kind, contactId }: Props) => {
  const { receipts } = useReceipts();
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

  return (
    <div className="mb-4">
      <h2 className="font-semibold text-foreground mb-2">
        {kind === 'customer' ? 'Payments Received' : 'Payments Paid'}
      </h2>
      <div className="rounded-lg border bg-card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="text-left p-2">Date</th>
              <th className="text-left p-2">{kind === 'customer' ? 'Received Method' : 'Paid Method'}</th>
              <th className="text-left p-2">Notes</th>
              <th className="text-right p-2">Amount</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={4} className="p-3 text-center text-muted-foreground">No payments yet</td></tr>
            ) : rows.map(r => (
              <tr key={r.key} className="border-t">
                <td className="p-2 whitespace-nowrap">{r.date}</td>
                <td className="p-2">{r.method}</td>
                <td className="p-2 text-muted-foreground">{r.note}</td>
                <td className="p-2 text-right font-medium">Rs. {r.amount.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t bg-muted/30 font-semibold">
                <td colSpan={3} className="p-2">Total</td>
                <td className="p-2 text-right">Rs. {total.toFixed(2)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
};
