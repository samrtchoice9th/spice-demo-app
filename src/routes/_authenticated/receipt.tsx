import { createFileRoute } from "@tanstack/react-router";
import ReceiptPage from "@/screens/ReceiptPage";
import { RoleProtectedRoute } from "@/components/RoleProtectedRoute";

export const Route = createFileRoute("/_authenticated/receipt")({
  head: () => ({ meta: [
    { title: "Receipts · Spice Pvt Ltd" },
    { name: "description", content: "Sales and purchase receipts for Spice Pvt Ltd." },
    { property: "og:title", content: "Receipts · Spice Pvt Ltd" },
    { property: "og:description", content: "Sales and purchase receipts for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <RoleProtectedRoute requiredRole="admin"><ReceiptPage /></RoleProtectedRoute>,
});
