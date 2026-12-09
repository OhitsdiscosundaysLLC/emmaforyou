import { createFileRoute } from "@tanstack/react-router";
import { handleContentGuard } from "@/lib/content-guard/run";

export const Route = createFileRoute("/api/content-guard")({
  server: { handlers: { POST: ({ request }) => handleContentGuard(request), GET: () => Response.json({ ok: false }, { status: 405 }) } },
});
