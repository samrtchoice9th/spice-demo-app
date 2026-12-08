import { createFileRoute } from "@tanstack/react-router";
import Report from "@/screens/Report";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [
    { title: "Report · Spice Pvt Ltd" },
    { name: "description", content: "Sales, purchase and profit reports for Spice Pvt Ltd." },
    { property: "og:title", content: "Report · Spice Pvt Ltd" },
    { property: "og:description", content: "Sales, purchase and profit reports for Spice Pvt Ltd." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: () => <Report />,
});
