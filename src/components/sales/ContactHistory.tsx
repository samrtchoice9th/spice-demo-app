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

  const fmt = (n: number) => "Rs." + Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const fmtTime = (t?: string) => {
    if (!t) return "";
    const m = t.match(/(\d{1,2}):(\d{2})/);
    return m ? `${(m[1] ?? "").padStart(2, "0")}:${m[2] ?? ""}` : "";
  };
  const typeLabel = kind === "customer" ? "Sale" : "Purchase";

  return (
    <div className="mt-1 border rounded-md bg-card px-2 py-1.5 text-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
        <span><span className="text-muted-foreground">Bills </span><b>{totals.count}</b></span>
        <span><span className="text-muted-foreground">Total </span><b>{fmt(totals.total)}</b></span>
        <span><span className="text-muted-foreground">Paid </span><b className="text-primary">{fmt(totals.paid)}</b></span>
        <span><span className="text-muted-foreground">Due </span><b className={totals.due > 0 ? "text-destructive" : ""}>{fmt(totals.due)}</b></span>
        <button type="button" className="ml-auto text-primary underline"
          onClick={() => navigate(`/${kind === "customer" ? "customers" : "suppliers"}/${contactId}`)}>
          Full history
        </button>
      </div>
      {rows === null ? (
        <div className="text-muted-foreground mt-1">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="text-muted-foreground mt-1">No previous transactions.</div>
      ) : (
        <div className="mt-1 max-h-24 overflow-y-auto divide-y border-t">
          {rows.map((r) => {
            const due = Number(r.due_amount) > 0;
            return (
              <div key={r.id} className="flex items-center gap-2 py-0.5">
                <span className="text-muted-foreground w-28 shrink-0">{r.date} {fmtTime(r.time)}</span>
                <span className="rounded bg-secondary text-secondary-foreground px-1.5 text-[10px]">{typeLabel}</span>
                <span className="ml-auto font-medium">{fmt(r.total_amount)}</span>
                <span className={`rounded px-1.5 text-[10px] ${due ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
                  {due ? `Due ${fmt(r.due_amount)}` : "Paid"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
