import { createFileRoute } from "@tanstack/react-router";
import Sales from "@/screens/Sales";

export const Route = createFileRoute("/_authenticated/sales")({
  head: () => ({ meta: [
    { title: "Sales · Spice Pvt Ltd" },
    { name: "description", content: "Customer sales, repeat orders and receipts for Spice Pvt Ltd." },
    { property: "og:title", content: "Sales · Spice Pvt Ltd" },
    { property: "og:description", content: "Customer sales, repeat orders and receipts for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Sales />,
});
