import { createFileRoute } from "@tanstack/react-router";
import Customers from "@/screens/Customers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/")({
  head: () => ({ meta: [
    { title: "Customers · Spice Pvt Ltd" },
    { name: "description", content: "Customer accounts and balances for Spice Pvt Ltd." },
    { property: "og:title", content: "Customers · Spice Pvt Ltd" },
    { property: "og:description", content: "Customer accounts and balances for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Customers /></RoleProtectedRoute>,
});
