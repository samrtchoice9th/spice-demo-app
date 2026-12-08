import { createFileRoute } from "@tanstack/react-router";
import Ledger from "@/screens/Ledger";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/ledger")({
  head: () => ({ meta: [
    { title: "Ledger · Spice Pvt Ltd" },
    { name: "description", content: "Shop account balances and transactions for Spice Pvt Ltd." },
    { property: "og:title", content: "Ledger · Spice Pvt Ltd" },
    { property: "og:description", content: "Shop account balances and transactions for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Ledger /></RoleProtectedRoute>,
});
