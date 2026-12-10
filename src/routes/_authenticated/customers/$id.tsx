import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import CustomerDetail from "@/screens/CustomerDetail";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/$id")({
  head: () => ({ meta: [
    { title: `Customer · ${APP_NAME}` },
    { name: "description", content: `Customer account, payments and receipts for ${APP_NAME}.` },
    { property: "og:title", content: `Customer · ${APP_NAME}` },
    { property: "og:description", content: `Customer account, payments and receipts for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><CustomerDetail /></RoleProtectedRoute>,
});
