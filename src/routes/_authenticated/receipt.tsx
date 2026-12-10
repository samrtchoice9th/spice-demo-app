import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import ReceiptPage from "@/screens/ReceiptPage";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/receipt")({
  head: () => ({ meta: [
    { title: `Receipts · ${APP_NAME}` },
    { name: "description", content: `Sales and purchase receipts for ${APP_NAME}.` },
    { property: "og:title", content: `Receipts · ${APP_NAME}` },
    { property: "og:description", content: `Sales and purchase receipts for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><ReceiptPage /></RoleProtectedRoute>,
});
