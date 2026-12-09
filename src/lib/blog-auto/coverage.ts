/**
 * Daily content coverage and spending (pure, tested in tests/assistant/coverage-engine.spec.ts).
 * - Coverage mode spreads `daily_target` runs evenly across the publishing window, and each run targets the
 *   service family that is least covered (none today first, then the longest since its last piece).
 * - Spending: the owner sets a monthly cap. Each day may spend what is left of the month divided by the days left,
 *   and a run starts only when its expected cost (average of recent runs) fits in today's allowance.
 */
import { contentFamilies, type ContentFamily } from "@/lib/content-families";

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** Publishing times for the day. Fixed slots unless coverage mode asks for more runs than there are slots. */
export function daySlots(s: { slots: string[]; daily_target: number; coverage_mode?: boolean; window_start?: string; window_end?: string }): string[] {
  const fixed = [...new Set(s.slots.filter((x) => HHMM.test(x)))].sort();
  if (!s.coverage_mode || s.daily_target <= fixed.length) return fixed;
  const a = toMin(HHMM.test(s.window_start ?? "") ? s.window_start! : "06:00"), b = toMin(HHMM.test(s.window_end ?? "") ? s.window_end! : "21:00");
  const n = Math.max(1, Math.min(60, s.daily_target));
  const span = Math.max(10, b - a);
  // Never closer than 10 minutes apart (one run per cron tick).
  const step = Math.max(10, Math.floor(span / n));
  return Array.from({ length: n }, (_, i) => fmt(Math.min(b, a + i * step)));
}

export interface Budget { cap: number; monthSpent: number; todaySpent: number; daysLeft: number; allowanceToday: number; estPerRun: number; runsLeftToday: number; ok: boolean; reason: string }

/** Whether another run fits the owner's monthly cap today. */
export function budget(o: { cap: number; monthSpent: number; todaySpent: number; daysLeftInMonth: number; estPerRun: number }): Budget {
  const daysLeft = Math.max(1, o.daysLeftInMonth);
  const remaining = Math.max(0, o.cap - o.monthSpent + o.todaySpent); // today's spend is part of today's allowance
  const allowanceToday = remaining / daysLeft;
  const est = Math.max(0.00001, o.estPerRun);
  const runsLeftToday = Math.max(0, Math.floor((allowanceToday - o.todaySpent) / est));
  const ok = o.cap > 0 && o.monthSpent + est <= o.cap && o.todaySpent + est <= allowanceToday;
  const reason = o.cap <= 0 ? "Monthly spending limit is $0 (content engine off)."
    : o.monthSpent + est > o.cap ? `Monthly spending limit reached ($${o.monthSpent.toFixed(4)} of $${o.cap.toFixed(2)}).`
    : !ok ? `Today's share of the monthly limit is used ($${o.todaySpent.toFixed(4)} of $${allowanceToday.toFixed(4)}).` : "";
  return { cap: o.cap, monthSpent: o.monthSpent, todaySpent: o.todaySpent, daysLeft, allowanceToday, estPerRun: est, runsLeftToday, ok, reason };
}

export const runCost = (inTok: number, outTok: number, pricePerMIn: number, pricePerMOut: number) => (inTok * pricePerMIn + outTok * pricePerMOut) / 1_000_000;

/**
 * The family a news item should be written for: among families fed by the item's topic area, the one whose keywords
 * match best, preferring families with nothing today and those covered longest ago.
 */
export function pickFamily(item: { industry: string; title: string; summary?: string | null }, coveredToday: Set<string>, lastCovered: Map<string, number>, now = Date.now(), fams: ContentFamily[] = contentFamilies()): { family: ContentFamily; boost: number } | null {
  const text = `${item.title} ${item.summary ?? ""}`.toLowerCase();
  const options = fams.filter((f) => f.industries.includes(item.industry));
  if (!options.length) return null;
  const scored = options.map((f, i) => {
    const kw = f.keywords.filter((k) => new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)).length;
    const days = lastCovered.has(f.id) ? (now - lastCovered.get(f.id)!) / 864e5 : 30;
    const boost = (coveredToday.has(f.id) ? -25 : 20) + Math.min(15, Math.round(days));
    return { family: f, kw, boost, i, s: kw * 6 + boost };
  });
  // Only a family the item is actually about may claim it (no stretching a story to fill a gap).
  const relevant = scored.filter((x) => x.kw > 0).sort((a, b) => b.s - a.s);
  if (relevant.length) return { family: relevant[0].family, boost: relevant[0].boost };
  // Nothing matches: the topic area's main family, with no coverage boost.
  const main = scored.sort((a, b) => a.i - b.i)[0];
  return { family: main.family, boost: 0 };
}

/** Days left in the month (including today) for a local date "YYYY-MM-DD". */
export function daysLeftInMonth(localDate: string): number {
  const [y, m, d] = localDate.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - d + 1;
}

/** Split a checklist-style markdown body into sections of items (for resources). */
export function sectionsFromMarkdown(md: string): { title: string; items: string[]; checklist: boolean }[] {
  const out: { title: string; items: string[]; checklist: boolean }[] = [];
  let cur: { title: string; items: string[]; checklist: boolean } | null = null;
  for (const line of md.split("\n")) {
    const h = line.match(/^##\s+(.+)/);
    if (h) { cur = { title: h[1].trim(), items: [], checklist: true }; out.push(cur); continue; }
    const li = line.match(/^\s*(?:[-*]|\d+\.)\s+(?:\[[ x]\]\s+)?(.+)/);
    if (li && cur) cur.items.push(li[1].replace(/\*\*/g, "").trim());
  }
  return out.filter((x) => x.items.length >= 2);
}
