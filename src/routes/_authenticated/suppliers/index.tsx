import { createFileRoute } from "@tanstack/react-router";
import Suppliers from "@/screens/Suppliers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/suppliers/")({
  head: () => ({ meta: [{ title: "Suppliers · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Suppliers /></RoleProtectedRoute>,
});
