import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/screens/Auth";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in · AK Spice Trading" },
      { name: "description", content: "Sign in to AK Spice Trading." },
      { property: "og:title", content: "Sign in · AK Spice Trading" },
      { property: "og:description", content: "Sign in to AK Spice Trading." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});
