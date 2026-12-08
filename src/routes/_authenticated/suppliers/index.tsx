import { createFileRoute } from "@tanstack/react-router";
import Suppliers from "@/screens/Suppliers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/")({
  head: () => ({ meta: [
    { title: "Suppliers · Spice Pvt Ltd" },
    { name: "description", content: "Supplier accounts and balances for Spice Pvt Ltd." },
    { property: "og:title", content: "Suppliers · Spice Pvt Ltd" },
    { property: "og:description", content: "Supplier accounts and balances for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Suppliers /></RoleProtectedRoute>,
});
