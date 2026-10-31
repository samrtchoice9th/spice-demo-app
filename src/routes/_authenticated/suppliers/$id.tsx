import { createFileRoute } from "@tanstack/react-router";
import SupplierDetail from "@/screens/SupplierDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/$id")({
  head: () => ({ meta: [{ title: "Supplier · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><SupplierDetail /></RoleProtectedRoute>,
});
