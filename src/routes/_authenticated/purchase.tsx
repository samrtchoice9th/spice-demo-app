import { createFileRoute } from "@tanstack/react-router";
import Purchase from "@/screens/Purchase";

export const Route = createFileRoute("/_authenticated/purchase")({
  head: () => ({ meta: [{ title: "Purchase · Spice Pvt Ltd" }] }),
  component: () => <Purchase />,
});
