import { createFileRoute } from "@tanstack/react-router";
import Inventory from "@/screens/Inventory";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/inventory")({
  head: () => ({ meta: [{ title: "Inventory · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="super_admin"><Inventory /></RoleProtectedRoute>,
});
