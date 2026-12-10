import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Inventory from "@/screens/Inventory";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [
    { title: `Inventory · ${APP_NAME}` },
    { name: "description", content: `Products, selling prices and stock levels for ${APP_NAME}.` },
    { property: "og:title", content: `Inventory · ${APP_NAME}` },
    { property: "og:description", content: `Products, selling prices and stock levels for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Inventory /></RoleProtectedRoute>,
});
