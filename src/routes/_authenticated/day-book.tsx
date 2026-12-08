import { createFileRoute } from "@tanstack/react-router";
import DayBook from "@/screens/DayBook";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/day-book")({
  head: () => ({ meta: [
    { title: "Day Book · Spice Pvt Ltd" },
    { name: "description", content: "Daily income, payments and expenses for Spice Pvt Ltd." },
    { property: "og:title", content: "Day Book · Spice Pvt Ltd" },
    { property: "og:description", content: "Daily income, payments and expenses for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><DayBook /></RoleProtectedRoute>,
});
