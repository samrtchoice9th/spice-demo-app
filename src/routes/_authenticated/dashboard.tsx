import { createFileRoute } from "@tanstack/react-router";
import Dashboard from "@/screens/Dashboard";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Dashboard /></RoleProtectedRoute>,
});
