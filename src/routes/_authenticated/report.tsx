import { createFileRoute } from "@tanstack/react-router";
import Report from "@/screens/Report";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [{ title: "Report · AK Spice Trading" }] }),
  component: () => <Report />,
});
