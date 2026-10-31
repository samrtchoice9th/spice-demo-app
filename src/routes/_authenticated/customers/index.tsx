import { createFileRoute } from "@tanstack/react-router";
import Customers from "@/screens/Customers";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/customers/")({
  head: () => ({ meta: [{ title: "Customers · AK Spice Trading" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><Customers /></RoleProtectedRoute>,
});
