import { createFileRoute } from "@tanstack/react-router";
import DayBook from "@/screens/DayBook";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/day-book")({
  head: () => ({ meta: [{ title: "Day Book · Spice Pvt Ltd" }] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><DayBook /></RoleProtectedRoute>,
});
