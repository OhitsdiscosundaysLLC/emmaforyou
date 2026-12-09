import { createFileRoute } from "@tanstack/react-router";
import { handleEscalate } from "@/lib/ai/assistant-escalate";
import { methodNotAllowed } from "@/lib/api-method";

export const Route = createFileRoute("/api/assistant-escalate")({
  server: { handlers: { GET: methodNotAllowed(), POST: ({ request }) => handleEscalate(request) } },
});
