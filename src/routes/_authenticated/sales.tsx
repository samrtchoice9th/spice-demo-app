import { createFileRoute } from "@tanstack/react-router";
import Sales from "@/screens/Sales";

export const Route = createFileRoute("/_authenticated/sales")({
  head: () => ({ meta: [{ title: "Sales · Spice Pvt Ltd" }] }),
  component: () => <Sales />,
});
