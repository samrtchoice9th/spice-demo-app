import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Customers from "@/screens/Customers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/")({
  head: () => ({ meta: [
    { title: `Bazar Bill · ${APP_NAME}` },
    { name: "description", content: `Customer accounts and balances for ${APP_NAME}.` },
    { property: "og:title", content: `Bazar Bill · ${APP_NAME}` },
    { property: "og:description", content: `Customer accounts and balances for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Customers /></RoleProtectedRoute>,
});
