import { createFileRoute } from "@tanstack/react-router";
import ReceiptPage from "@/screens/ReceiptPage";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/receipt")({
  head: () => ({ meta: [{ title: "Receipts · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><ReceiptPage /></RoleProtectedRoute>,
});
