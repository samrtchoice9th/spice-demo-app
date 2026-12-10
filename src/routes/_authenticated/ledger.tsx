import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Ledger from "@/screens/Ledger";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/ledger")({
  head: () => ({ meta: [
    { title: `Ledger · ${APP_NAME}` },
    { name: "description", content: `Shop account balances and transactions for ${APP_NAME}.` },
    { property: "og:title", content: `Ledger · ${APP_NAME}` },
    { property: "og:description", content: `Shop account balances and transactions for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Ledger /></RoleProtectedRoute>,
});
