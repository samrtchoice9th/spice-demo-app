import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Sales from "@/screens/Sales";

export const Route = createFileRoute("/_authenticated/sales")({
  head: () => ({ meta: [
    { title: `Sales · ${APP_NAME}` },
    { name: "description", content: `Customer sales, repeat orders and receipts for ${APP_NAME}.` },
    { property: "og:title", content: `Sales · ${APP_NAME}` },
    { property: "og:description", content: `Customer sales, repeat orders and receipts for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Sales />,
});
