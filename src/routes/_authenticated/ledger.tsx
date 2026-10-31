import { createFileRoute } from "@tanstack/react-router";
import Ledger from "@/screens/Ledger";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/ledger")({
  head: () => ({ meta: [{ title: "Ledger · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Ledger /></RoleProtectedRoute>,
});
