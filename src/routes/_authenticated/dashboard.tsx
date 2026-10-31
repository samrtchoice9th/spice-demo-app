import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/screens/Dashboard";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Dashboard /></RoleProtectedRoute>,
});
