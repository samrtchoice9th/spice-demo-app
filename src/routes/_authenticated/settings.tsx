import { createFileRoute } from "@tanstack/react-router";
import Settings from "@/screens/Settings";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Settings /></RoleProtectedRoute>,
});
