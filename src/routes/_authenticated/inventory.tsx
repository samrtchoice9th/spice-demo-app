import { createFileRoute } from "@tanstack/react-router";
import Inventory from "@/screens/Inventory";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [
    { title: "Inventory · Spice Pvt Ltd" },
    { name: "description", content: "Products, selling prices and stock levels for Spice Pvt Ltd." },
    { property: "og:title", content: "Inventory · Spice Pvt Ltd" },
    { property: "og:description", content: "Products, selling prices and stock levels for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Inventory /></RoleProtectedRoute>,
});
