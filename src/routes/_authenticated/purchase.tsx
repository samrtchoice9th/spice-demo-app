import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Purchase from "@/screens/Purchase";

export const Route = createFileRoute("/_authenticated/purchase")({
  head: () => ({ meta: [
    { title: `Purchase · ${APP_NAME}` },
    { name: "description", content: `Supplier purchases, cost prices and selling prices for ${APP_NAME}.` },
    { property: "og:title", content: `Purchase · ${APP_NAME}` },
    { property: "og:description", content: `Supplier purchases, cost prices and selling prices for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Purchase />,
});
