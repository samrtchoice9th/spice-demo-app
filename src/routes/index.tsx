import { APP_NAME } from "@/config/branding";
import { createFileRoute, redirect } from "@tanstack/react-router";

// Home opens the dashboard; non-owners are sent on to Sales by the role check there.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: APP_NAME },
      { name: "description", content: `Sales, purchases, stock and accounts for ${APP_NAME}.` },
      { property: "og:title", content: APP_NAME },
      { property: "og:description", content: `Sales, purchases, stock and accounts for ${APP_NAME}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
