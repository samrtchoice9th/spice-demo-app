import { APP_NAME } from "@/config/branding";
import { createFileRoute } from "@tanstack/react-router";
import Auth from "@/screens/Auth";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: `Sign in · ${APP_NAME}` },
      { name: "description", content: `Sign in to ${APP_NAME}.` },
      { property: "og:title", content: `Sign in · ${APP_NAME}` },
      { property: "og:description", content: `Sign in to ${APP_NAME}.` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});
