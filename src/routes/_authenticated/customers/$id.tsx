import { createFileRoute } from "@tanstack/react-router";
import CustomerDetail from "@/screens/CustomerDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/$id")({
  head: () => ({ meta: [
    { title: "Customer · Spice Pvt Ltd" },
    { name: "description", content: "Customer account, payments and receipts for Spice Pvt Ltd." },
    { property: "og:title", content: "Customer · Spice Pvt Ltd" },
    { property: "og:description", content: "Customer account, payments and receipts for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><CustomerDetail /></RoleProtectedRoute>,
});
