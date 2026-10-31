import { createFileRoute } from "@tanstack/react-router";
import SupplierDetail from "@/screens/SupplierDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/$id")({
  head: () => ({ meta: [{ title: "Supplier · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><SupplierDetail /></RoleProtectedRoute>,
});
