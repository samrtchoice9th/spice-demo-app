import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import SupplierDetail from "@/screens/SupplierDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/$id")({
  head: () => ({ meta: [
    { title: `Supplier · ${APP_NAME}` },
    { name: "description", content: `Supplier account, payments and receipts for ${APP_NAME}.` },
    { property: "og:title", content: `Supplier · ${APP_NAME}` },
    { property: "og:description", content: `Supplier account, payments and receipts for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><SupplierDetail /></RoleProtectedRoute>,
});
