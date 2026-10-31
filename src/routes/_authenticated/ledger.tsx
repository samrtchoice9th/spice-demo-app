import { createFileRoute } from "@tanstack/react-router";
import Ledger from "@/screens/Ledger";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/ledger")({
  head: () => ({ meta: [{ title: "Ledger · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Ledger /></RoleProtectedRoute>,
});
