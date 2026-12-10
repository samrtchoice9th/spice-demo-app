import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Settings from "@/screens/Settings";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: `Settings · ${APP_NAME}` },
    { name: "description", content: `Shop settings and staff management for ${APP_NAME}.` },
    { property: "og:title", content: `Settings · ${APP_NAME}` },
    { property: "og:description", content: `Shop settings and staff management for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Settings /></RoleProtectedRoute>,
});
