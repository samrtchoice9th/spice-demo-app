import { createFileRoute } from "@tanstack/react-router";
import Report from "@/screens/Report";

export const Route = createFileRoute("/_authenticated/report")({
  head: () => ({ meta: [{ title: "Report · Spice Pvt Ltd" }] }),
  component: () => <Report />,
});
