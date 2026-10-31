import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/screens/Auth";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in · Spice Pvt Ltd" },
      { name: "description", content: "Sign in to Spice Pvt Ltd." },
      { property: "og:title", content: "Sign in · Spice Pvt Ltd" },
      { property: "og:description", content: "Sign in to Spice Pvt Ltd." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});
