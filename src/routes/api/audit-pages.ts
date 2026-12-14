import { createFileRoute } from "@tanstack/react-router";
import { handleAuditPages } from "@/lib/ai/audit-pages-handler";
import { methodNotAllowed } from "@/lib/api-method";

export const Route = createFileRoute("/api/audit-pages")({
  server: { handlers: { GET: methodNotAllowed(), POST: ({ request }) => handleAuditPages(request) } },
});
