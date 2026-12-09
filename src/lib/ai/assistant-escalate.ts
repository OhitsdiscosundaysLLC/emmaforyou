import { createServerOnlyFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminDb, checkLimits, checkOrigin, readJson } from "./guard";
import { SERVICES } from "../services-data";

/**
 * Emma AI human handover (POST /api/assistant-escalate, master spec part 5). Only runs after the visitor ticks the
 * consent box: saves their question, the contact details they typed and the conversation reference as a
 * tool_requests row (which fires notify_new_lead → owner email when Resend is configured) and marks the conversation
 * "escalated" for the admin inbox. It never claims anyone was notified; the reply only says the question was saved.
 */
const schema = z.object({
  conversationId: z.string().regex(/^[A-Za-z0-9_-]{12,40}$/),
  name: z.string().trim().min(1).max(120),
  contact: z.string().trim().min(5).max(200),
  method: z.enum(["email", "whatsapp", "phone"]).optional().default("email"),
  business: z.string().trim().max(160).optional().default(""),
  question: z.string().trim().min(3).max(1200),
  page: z.string().max(200).optional().default("/"),
  service: z.string().max(80).optional(),
  reason: z.enum(["low_confidence", "asked_for_person", "custom_request", "visitor_choice"]).optional().default("visitor_choice"),
  consent: z.literal(true),
});

const SLUGS = new Set(SERVICES.map((s) => s.slug));

export function contactValid(method: "email" | "whatsapp" | "phone", contact: string): boolean {
  if (method === "email") return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact);
  return contact.replace(/\D/g, "").length >= 7;
}

export const handleEscalate = createServerOnlyFn(async (request: Request) => {
  const bad = checkOrigin(request);
  if (bad) return bad.response;
  const body = await readJson(request, 12000);
  if (!body.ok) return body.response;
  const parsed = schema.safeParse(body.value);
  if (!parsed.success) return Response.json({ message: "Please add your name, a way to reach you and tick the consent box." }, { status: 400 });
  const v = parsed.data;
  if (!contactValid(v.method, v.contact)) return Response.json({ message: v.method === "email" ? "Please check the email address." : "Please include the full number with country code." }, { status: 400 });

  const limit = await checkLimits(request, "assistant_escalate", { perVisitor: 5, global: 200, label: "questions to the team", worksWithoutAi: true });
  if (!limit.ok) return limit.response;

  const db = await adminDb();
  const service = v.service && SLUGS.has(v.service) ? v.service : null;
  const { data: convo } = await db.from("assistant_conversations").select("messages,stage").eq("id", v.conversationId).maybeSingle();
  const transcript = Array.isArray(convo?.messages)
    ? (convo!.messages as { role: string; content: string }[]).slice(-10).map((m) => `${m.role === "user" ? "Visitor" : "Emma"}: ${String(m.content).slice(0, 300)}`).join("\n")
    : "";
  const { data: row, error } = await db.from("tool_requests").insert({
    tool: "Emma AI: question for the team",
    name: v.name,
    whatsapp: v.method === "email" ? null : v.contact.slice(0, 40),
    email: v.method === "email" ? v.contact : null,
    summary: [
      `Question: ${v.question}`,
      v.business ? `Business: ${v.business}` : "",
      service ? `Service: ${service}` : "",
      `Preferred reply: ${v.method}`,
      `Why it came to you: ${v.reason.replace(/_/g, " ")}`,
      `Page: ${v.page}`,
      `Conversation: ${v.conversationId}`,
      transcript ? `Recent messages:\n${transcript}` : "",
    ].filter(Boolean).join("\n").slice(0, 3000),
  }).select("id").maybeSingle();
  if (error || !row) return Response.json({ message: "That didn't save. Please try again or use WhatsApp." }, { status: 500 });

  const escalation = { reason: v.reason, question: v.question.slice(0, 600), method: v.method, business: v.business || null, request_id: row.id, at: new Date().toISOString() };
  if (convo) {
    await db.from("assistant_conversations").update({ status: "escalated", handoff: true, lead: true, escalation, ...(service ? { service } : {}), updated_at: new Date().toISOString() }).eq("id", v.conversationId);
  } else {
    await db.from("assistant_conversations").insert({ id: v.conversationId, page: v.page.slice(0, 200), messages: [{ role: "user", content: v.question.slice(0, 800) }], turns: 1, handoff: true, lead: true, status: "escalated", escalation, service, last_question: v.question.slice(0, 300) });
  }
  await db.from("lead_crm").upsert({ lead_key: `t-${row.id}`, status: "contact_required", service, conversation_id: v.conversationId, updated_at: new Date().toISOString() });

  return Response.json({ ok: true, reply: `Thanks ${v.name.split(" ")[0]}, your question is saved for the EmmaForYou team with this conversation, so you won't need to repeat yourself. They reply by ${v.method === "email" ? "email" : v.method === "whatsapp" ? "WhatsApp" : "phone"}.` }, { headers: { "Cache-Control": "no-store" } });
});
