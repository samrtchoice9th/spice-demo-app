import { createFileRoute } from "@tanstack/react-router";

// Same-origin endpoint for receipt/stock writes. The handler verifies the caller's bearer token.
export const Route = createFileRoute("/api/manage-receipt")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleManageReceipt } = await import("@/server/manage-receipt.server");
        return handleManageReceipt(request);
      },
    },
  },
});
