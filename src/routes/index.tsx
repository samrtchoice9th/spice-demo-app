import { createFileRoute, redirect } from "@tanstack/react-router";

// Home opens the dashboard; non-owners are sent on to Sales by the role check there.
export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "AK Spice Trading" },
      { name: "description", content: "Sales, purchases, stock and accounts for AK Spice Trading." },
      { property: "og:title", content: "AK Spice Trading" },
      { property: "og:description", content: "Sales, purchases, stock and accounts for AK Spice Trading." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
