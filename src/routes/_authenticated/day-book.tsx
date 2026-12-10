import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import DayBook from "@/screens/DayBook";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/day-book")({
  head: () => ({ meta: [
    { title: `Day Book · ${APP_NAME}` },
    { name: "description", content: `Daily income, payments and expenses for ${APP_NAME}.` },
    { property: "og:title", content: `Day Book · ${APP_NAME}` },
    { property: "og:description", content: `Daily income, payments and expenses for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><DayBook /></RoleProtectedRoute>,
});
