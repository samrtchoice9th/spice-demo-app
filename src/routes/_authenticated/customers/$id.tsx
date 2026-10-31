import { createFileRoute } from "@tanstack/react-router";
import CustomerDetail from "@/screens/CustomerDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/$id")({
  head: () => ({ meta: [{ title: "Customer · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><CustomerDetail /></RoleProtectedRoute>,
});
