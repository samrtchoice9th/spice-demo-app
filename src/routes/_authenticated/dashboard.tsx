import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/screens/Dashboard";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Dashboard · Spice Pvt Ltd" },
    { name: "description", content: "Shop totals and recent activity for Spice Pvt Ltd." },
    { property: "og:title", content: "Dashboard · Spice Pvt Ltd" },
    { property: "og:description", content: "Shop totals and recent activity for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Dashboard /></RoleProtectedRoute>,
});
