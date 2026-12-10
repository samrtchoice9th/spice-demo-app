import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Report from "@/screens/Report";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [
    { title: `Report · ${APP_NAME}` },
    { name: "description", content: `Sales, purchase and profit reports for ${APP_NAME}.` },
    { property: "og:title", content: `Report · ${APP_NAME}` },
    { property: "og:description", content: `Sales, purchase and profit reports for ${APP_NAME}.` },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Report />,
});
