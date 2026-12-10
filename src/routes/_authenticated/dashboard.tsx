import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/screens/Dashboard";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: `Dashboard · ${APP_NAME}` },
    { name: "description", content: `Shop totals and recent activity for ${APP_NAME}.` },
    { property: "og:title", content: `Dashboard · ${APP_NAME}` },
    { property: "og:description", content: `Shop totals and recent activity for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Dashboard /></RoleProtectedRoute>,
});
