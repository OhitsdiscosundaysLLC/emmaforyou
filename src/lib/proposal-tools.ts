/**
 * Proposal builder helpers (pure; tests in tests/tools/proposal-tools.spec.ts): form checks that say what's missing,
 * a plain-text/Markdown version of the proposal for pasting into an email, and a private browser draft.
 * Prices come only from pricing-data TIERS (passed in), never from the AI text.
 */
import type { ProposalDoc, ProposalRequest } from "./proposal";

export type FieldKey = "business" | "contactName" | "goals";
/** Same minimums as proposalRequestSchema, in words the visitor can act on. */
export function missingFields(f: Pick<ProposalRequest, "business" | "contactName" | "goals">): { key: FieldKey; message: string }[] {
  const out: { key: FieldKey; message: string }[] = [];
  if (f.business.trim().length < 2) out.push({ key: "business", message: "Add your business name (at least 2 characters)." });
  if (f.contactName.trim().length < 2) out.push({ key: "contactName", message: "Add your name (at least 2 characters)." });
  if (!f.goals.length) out.push({ key: "goals", message: "Choose at least one thing you want to achieve." });
  return out;
}

export function acceptMissing(a: { name: string; whatsapp: string; email: string; agree: boolean }): string[] {
  const out: string[] = [];
  if (a.name.trim().length < 2) out.push("type your full name");
  if (a.whatsapp.trim().length < 6 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email.trim())) out.push("add a WhatsApp number or a valid email");
  if (!a.agree) out.push("tick the box to confirm the plan");
  return out;
}

export interface TierInfo { name: string; monthly: number; annual: number; features: readonly string[]; custom?: boolean }

export function proposalMarkdown(doc: ProposalDoc, req: ProposalRequest, tier: TierInfo, o: { date: string; validUntil: string; site: string }): string {
  const price = tier.custom ? "Custom quote" : `$${tier.monthly} / month${tier.annual > 0 && tier.annual < tier.monthly ? ` (or $${tier.annual}/month billed yearly)` : ""}`;
  const L = [
    `# ${doc.title}`, "",
    `Prepared for ${req.contactName}, ${req.business}, on ${o.date}, by Emmanuel Oluwaseun Akinloye, EmmaForYou.`, "",
    "## Summary", "", doc.summary, "",
    "## Your goals", "", ...doc.goals.map((g) => `- ${g}`), "",
    "## What's in the way", "", ...doc.challenges.map((c) => `- ${c}`), "",
    "## The plan", "",
  ];
  doc.phases.forEach((p, i) => { L.push(`${i + 1}. **${p.name}** (${p.when})`, ...p.deliverables.map((d) => `   - ${d}`)); });
  L.push("", "## Investment", "", `Recommended plan: **${tier.name}**: ${price}.`, "", doc.planReason, "", ...tier.features.map((f) => `- ${f}`));
  if (doc.extras.length) L.push("", "One-off work:", ...doc.extras.map((x) => `- ${x.item}: ${x.note}`));
  L.push("", `Prices in US dollars as published at ${o.site}/pricing on ${o.date}. Valid until ${o.validUntil}. Month-to-month; ad spend is paid directly to the platforms.`,
    "", "## How we'll measure progress", "", ...doc.measures.map((m) => `- **${m.metric}**: ${m.how}`),
    "", "## Next steps", "", ...doc.nextSteps.map((s, i) => `${i + 1}. ${s}`), "");
  return L.join("\n");
}

/** Private, browser-only draft (localStorage). Never sent anywhere; cleared by "Start over". */
export const DRAFT_KEY = "efy_proposal_draft_v1";
export interface Draft { form: ProposalRequest; doc: ProposalDoc | null; aiWritten: boolean; savedAt: string }
export function readDraft(raw: string | null, now = Date.now()): Draft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Draft;
    if (!d || typeof d !== "object" || !d.form || typeof d.form.business !== "string" || !Array.isArray(d.form.goals)) return null;
    if (now - Date.parse(d.savedAt) > 30 * 864e5) return null; // older than the 30-day validity: start fresh
    return d;
  } catch { return null; }
}
