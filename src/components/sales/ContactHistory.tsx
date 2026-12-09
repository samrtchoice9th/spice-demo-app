import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@/lib/router-compat";

type ContactKind = "customer" | "supplier";

type ReceiptSummary = {
  kind: ContactKind;
  contactId: string;
  total: number;
  paid: number;
  due: number;
  count: number;
};

const formatAmount = (amount: number | undefined) =>
  amount === undefined
    ? "—"
    : "Rs." +
      amount.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });

export function ContactHistory({ kind, contactId }: { kind: ContactKind; contactId: string }) {
  const [summary, setSummary] = useState<ReceiptSummary | null>(null);
  const totals = summary?.kind === kind && summary.contactId === contactId ? summary : null;

  useEffect(() => {
    let cancelled = false;
    const col = kind === "customer" ? "customer_id" : "supplier_id";
    supabase
      .from("receipts")
      .select("total_amount,paid_amount,due_amount")
      .eq(col, contactId)
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data }) => {
        if (cancelled) return;
        const receipts = data ?? [];
        setSummary({
          kind,
          contactId,
          total: receipts.reduce((sum, receipt) => sum + Number(receipt.total_amount), 0),
          paid: receipts.reduce((sum, receipt) => sum + Number(receipt.paid_amount), 0),
          due: receipts.reduce((sum, receipt) => sum + Number(receipt.due_amount), 0),
          count: receipts.length,
        });
      });
    return () => {
      cancelled = true;
    };
  }, [kind, contactId]);

  return (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 rounded-md border bg-card px-2 py-1.5 text-xs">
      <span>
        <span className="text-muted-foreground">Bills </span>
        <b>{totals?.count ?? "—"}</b>
      </span>
      <span>
        <span className="text-muted-foreground">Total </span>
        <b>{formatAmount(totals?.total)}</b>
      </span>
      <span>
        <span className="text-muted-foreground">Paid </span>
        <b className="text-primary">{formatAmount(totals?.paid)}</b>
      </span>
      <span>
        <span className="text-muted-foreground">Due </span>
        <b className={totals && totals.due > 0 ? "text-destructive" : undefined}>
          {formatAmount(totals?.due)}
        </b>
      </span>
      <Link
        to={`/${kind === "customer" ? "customers" : "suppliers"}/${contactId}`}
        className="ml-auto text-primary underline"
      >
        Full history
      </Link>
    </div>
  );
}
