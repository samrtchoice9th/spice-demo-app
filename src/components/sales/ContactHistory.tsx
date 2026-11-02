import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@/lib/router-compat";

type Row = {
  id: string;
  date: string;
  time: string;
  total_amount: number;
  paid_amount: number;
  due_amount: number;
};

export function ContactHistory({ kind, contactId }: { kind: "customer" | "supplier"; contactId: string }) {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [totals, setTotals] = useState({ total: 0, paid: 0, due: 0, count: 0 });
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    setRows(null);
    const col = kind === "customer" ? "customer_id" : "supplier_id";
    supabase
      .from("receipts")
      .select("id,date,time,total_amount,paid_amount,due_amount")
      .eq(col, contactId)
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data }) => {
        if (cancelled) return;
        const all = (data ?? []) as Row[];
        setTotals({
          total: all.reduce((s, r) => s + Number(r.total_amount), 0),
          paid: all.reduce((s, r) => s + Number(r.paid_amount), 0),
          due: all.reduce((s, r) => s + Number(r.due_amount), 0),
          count: all.length,
        });
        setRows(all.slice(0, 5));
      });
    return () => { cancelled = true; };
  }, [kind, contactId]);

  const fmt = (n: number) => Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="mt-2 border rounded-lg bg-card p-3 text-sm">
      <div className="grid grid-cols-3 gap-2 mb-2">
        <div><div className="text-xs text-muted-foreground">Total ({totals.count})</div><div className="font-semibold">{fmt(totals.total)}</div></div>
        <div><div className="text-xs text-muted-foreground">Paid</div><div className="font-semibold">{fmt(totals.paid)}</div></div>
        <div><div className="text-xs text-muted-foreground">Due</div><div className="font-semibold text-destructive">{fmt(totals.due)}</div></div>
      </div>
      {rows === null ? (
        <div className="text-muted-foreground text-xs">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="text-muted-foreground text-xs">No previous transactions.</div>
      ) : (
        <div className="max-h-40 overflow-y-auto divide-y">
          {rows.map((r) => (
            <div key={r.id} className="flex justify-between py-1 text-xs">
              <span className="text-muted-foreground">{r.date} {r.time?.slice(0, 5)}</span>
              <span>{fmt(r.total_amount)}{Number(r.due_amount) > 0 && <span className="text-destructive ml-2">due {fmt(r.due_amount)}</span>}</span>
            </div>
          ))}
        </div>
      )}
      <button type="button" className="mt-2 text-xs text-primary underline"
        onClick={() => navigate(`/${kind === "customer" ? "customers" : "suppliers"}/${contactId}`)}>
        View full history
      </button>
    </div>
  );
}
