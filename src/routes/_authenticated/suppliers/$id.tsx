import { createFileRoute } from "@tanstack/react-router";
import SupplierDetail from "@/screens/SupplierDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/$id")({
  head: () => ({ meta: [
    { title: "Supplier · Spice Pvt Ltd" },
    { name: "description", content: "Supplier account, payments and receipts for Spice Pvt Ltd." },
    { property: "og:title", content: "Supplier · Spice Pvt Ltd" },
    { property: "og:description", content: "Supplier account, payments and receipts for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><SupplierDetail /></RoleProtectedRoute>,
});
