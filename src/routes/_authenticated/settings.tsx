import { createFileRoute } from "@tanstack/react-router";
import Settings from "@/screens/Settings";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Settings · Spice Pvt Ltd" },
    { name: "description", content: "Shop settings and staff management for Spice Pvt Ltd." },
    { property: "og:title", content: "Settings · Spice Pvt Ltd" },
    { property: "og:description", content: "Shop settings and staff management for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Settings /></RoleProtectedRoute>,
});
