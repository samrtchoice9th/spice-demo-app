import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Suppliers from "@/screens/Suppliers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/")({
  head: () => ({ meta: [
    { title: `Suppliers · ${APP_NAME}` },
    { name: "description", content: `Supplier accounts and balances for ${APP_NAME}.` },
    { property: "og:title", content: `Suppliers · ${APP_NAME}` },
    { property: "og:description", content: `Supplier accounts and balances for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Suppliers /></RoleProtectedRoute>,
});
