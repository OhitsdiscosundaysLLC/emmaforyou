/**
 * Mandatory relevance check before publication (owner rule, 2026-12-09): an article must genuinely relate to its
 * assigned service family and satisfy a distinct user need. Never stretch a topic to meet a publishing target —
 * a failed check means the slot stays empty.
 * Two layers: a deterministic check here (tested in tests/assistant/content-guard.spec.ts), then a short AI review
 * (prompt + parser below) whose cost is counted in the run's usage.
 */
export interface RelevanceInput { title: string; excerpt: string; body: string; family: { id: string; name: string; href: string; keywords: string[] } | null }
export interface RelevanceResult { ok: boolean; reasons: string[]; headHits: string[]; bodyHits: number }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole-word (or whole-phrase) keyword matches, case-insensitive. */
export function keywordHits(text: string, keywords: string[]): string[] {
  const t = text.toLowerCase();
  return keywords.filter((k) => new RegExp(`(^|[^a-z0-9])${esc(k.toLowerCase())}(s|es)?([^a-z0-9]|$)`).test(t));
}

export function deterministicRelevance(d: RelevanceInput): RelevanceResult {
  const reasons: string[] = [];
  if (!d.family) return { ok: true, reasons, headHits: [], bodyHits: 0 }; // general blog slot with no family: the quality gate alone applies
  const head = `${d.title} ${d.excerpt}`;
  const headHits = keywordHits(head, d.family.keywords);
  const t = d.body.toLowerCase();
  let bodyHits = 0;
  for (const k of d.family.keywords) bodyHits += (t.match(new RegExp(`(^|[^a-z0-9])${esc(k.toLowerCase())}(s|es)?(?=[^a-z0-9]|$)`, "g")) ?? []).length;
  if (!headHits.length) reasons.push(`the title and summary never mention ${d.family.name} (none of: ${d.family.keywords.slice(0, 6).join(", ")})`);
  if (bodyHits < 4) reasons.push(`the body mentions ${d.family.name} topics only ${bodyHits} time(s); it is not mainly about this service`);
  if (!d.body.includes(`](${d.family.href})`)) reasons.push(`no link to the ${d.family.name} service page (${d.family.href})`);
  return { ok: reasons.length === 0, reasons, headHits, bodyHits };
}

export const RELEVANCE_SYSTEM = `You review articles before publication for EmmaForYou, a digital services agency. Be strict: reject an article that stretches an unrelated news story to fit a service, or that only restates generic advice already common on the site. Answer only with JSON: {"relevant": true|false, "user_need": "<the specific question or problem a reader has that this article answers, one sentence, or empty>", "reason": "<one sentence>"}`;

export function relevancePrompt(d: RelevanceInput, existingTitles: string[]): string {
  return `SERVICE FAMILY: ${d.family?.name ?? "general"} (${d.family?.href ?? "/"})
TITLE: ${d.title}
SUMMARY: ${d.excerpt}
ARTICLE (start):
${d.body.slice(0, 3500)}

RECENT TITLES ON THE SITE:
${existingTitles.slice(0, 25).map((t) => `- ${t}`).join("\n")}

Questions: 1) Does this article genuinely relate to the service family — would someone looking for ${d.family?.name ?? "these services"} find it useful — rather than borrowing a loosely related story? 2) Does it satisfy a distinct user need that the recent titles do not already cover? relevant = true only if both are yes.`;
}

export function parseRelevance(text: string): { relevant: boolean; user_need: string; reason: string } | null {
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) return null;
  try {
    const j = JSON.parse(m[0]) as Record<string, unknown>;
    if (typeof j.relevant !== "boolean") return null;
    const need = typeof j.user_need === "string" ? j.user_need.trim() : "";
    // A "relevant" verdict without a stated user need is not accepted.
    return { relevant: j.relevant && need.length >= 15, user_need: need, reason: typeof j.reason === "string" ? j.reason.trim().slice(0, 300) : "" };
  } catch { return null; }
}
