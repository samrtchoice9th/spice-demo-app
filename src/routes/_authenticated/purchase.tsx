import { createFileRoute } from "@tanstack/react-router";
import Purchase from "@/screens/Purchase";

export const Route = createFileRoute("/_authenticated/purchase")({
  head: () => ({ meta: [
    { title: "Purchase · Spice Pvt Ltd" },
    { name: "description", content: "Supplier purchases, cost prices and selling prices for Spice Pvt Ltd." },
    { property: "og:title", content: "Purchase · Spice Pvt Ltd" },
    { property: "og:description", content: "Supplier purchases, cost prices and selling prices for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Purchase />,
});
