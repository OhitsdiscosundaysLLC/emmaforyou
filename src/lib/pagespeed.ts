/**
 * Google PageSpeed Insights (free API; works without a key on Google's shared quota, or with PAGESPEED_API_KEY).
 * Server only. Used by the website audit and the store audit.
 *
 * - Lab data (Lighthouse on a simulated phone) and field data (Chrome UX Report: real Chrome users, last 28 days)
 *   are kept separate and labelled as such.
 * - Results are cached 12 h (memory + `pagespeed_cache`), always with the time Google measured them, and marked
 *   `cached` so the UI never presents an earlier measurement as fresh.
 * - Quota exhaustion (HTTP 429 / RESOURCE_EXHAUSTED) is reported as its own status and pauses further calls for
 *   30 min, so a busy day doesn't hammer the shared quota.
 * - Never throws; never enables billing.
 */
import type { Vitals } from "@/lib/audit";

export interface FieldMetric { p75: number; category: "FAST" | "AVERAGE" | "SLOW" | string }
export interface FieldData {
  scope: "page" | "origin"; // page-level data, or the whole site when the page alone has too few visits
  overall: string | null;
  lcp?: FieldMetric; inp?: FieldMetric; cls?: FieldMetric; fcp?: FieldMetric; ttfb?: FieldMetric;
}
export interface PageSpeedOutcome {
  status: "ok" | "quota" | "unavailable";
  message: string | null; // plain-language reason when not ok
  lab: Vitals | null;
  field: FieldData | null;
  screenshot: string | null;
  measuredAt: string | null; // when Google ran the test (ISO)
  cached: boolean;
  strategy: "mobile" | "desktop";
}

const TTL_MS = 12 * 3600_000;
const QUOTA_PAUSE_MS = 30 * 60_000;
const mem = new Map<string, { at: number; value: PageSpeedOutcome }>();
let quotaPausedUntil = 0;

export const QUOTA_MESSAGE = "Google's free speed-test quota is used up for now, so lab scores aren't included in this audit. Try again later; the other checks still ran.";
const UNAVAILABLE_MESSAGE = "Google's speed test didn't return a result for this page (it may have timed out or been blocked), so lab scores aren't included.";

function cacheKey(url: string, strategy: string): string {
  try { const u = new URL(url); u.hash = ""; return `${strategy}|${u.toString()}`.slice(0, 600); } catch { return `${strategy}|${url}`.slice(0, 600); }
}

/** Parse a PSI v5 response (exported for unit tests). */
export function parsePsi(data: unknown, strategy: "mobile" | "desktop"): PageSpeedOutcome | null {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const d = data as any;
  const lh = d?.lighthouseResult;
  if (!lh) return null;
  const pct = (k: string) => (typeof lh.categories?.[k]?.score === "number" ? Math.round(lh.categories[k].score * 100) : undefined);
  const disp = (k: string) => lh.audits?.[k]?.displayValue as string | undefined;
  const shot = lh.audits?.["final-screenshot"]?.details?.data;
  const fieldFrom = (exp: unknown, scope: "page" | "origin"): FieldData | null => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const e = exp as any;
    const m = e?.metrics;
    if (!m || typeof m !== "object" || !Object.keys(m).length) return null;
    const pick = (k: string): FieldMetric | undefined => (typeof m[k]?.percentile === "number" ? { p75: m[k].percentile, category: String(m[k].category ?? "") } : undefined);
    const cls = pick("CUMULATIVE_LAYOUT_SHIFT_SCORE");
    return {
      scope, overall: typeof e.overall_category === "string" ? e.overall_category : null,
      lcp: pick("LARGEST_CONTENTFUL_PAINT_MS"), inp: pick("INTERACTION_TO_NEXT_PAINT"), fcp: pick("FIRST_CONTENTFUL_PAINT_MS"),
      ttfb: pick("EXPERIMENTAL_TIME_TO_FIRST_BYTE"),
      cls: cls ? { p75: cls.p75 / 100, category: cls.category } : undefined, // CrUX reports CLS ×100
    };
  };
  // Page-level field data only counts when it isn't just the origin's data copied (PSI sets origin_fallback).
  const page = d.loadingExperience && !d.loadingExperience.origin_fallback ? fieldFrom(d.loadingExperience, "page") : null;
  return {
    status: "ok", message: null, strategy,
    lab: {
      performance: pct("performance"), accessibility: pct("accessibility"), seo: pct("seo"), bestPractices: pct("best-practices"),
      lcp: disp("largest-contentful-paint"), cls: disp("cumulative-layout-shift"), tbt: disp("total-blocking-time"),
      fcp: disp("first-contentful-paint"), speedIndex: disp("speed-index"),
    },
    field: page ?? fieldFrom(d.originLoadingExperience, "origin"),
    screenshot: typeof shot === "string" && shot.startsWith("data:image/") && shot.length < 400_000 ? shot : null,
    measuredAt: typeof lh.fetchTime === "string" ? lh.fetchTime : typeof d.analysisUTCTimestamp === "string" ? d.analysisUTCTimestamp : new Date().toISOString(),
    cached: false,
  };
}

/** True when a PSI error response means the free quota is exhausted (exported for tests). */
export function isQuotaError(status: number, body: unknown): boolean {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const e = (body as any)?.error;
  return status === 429 || e?.status === "RESOURCE_EXHAUSTED" || (Array.isArray(e?.errors) && e.errors.some((x: { reason?: string }) => /rateLimitExceeded|quotaExceeded|dailyLimitExceeded/i.test(String(x?.reason))));
}

type Db = { from: (t: string) => any }; // eslint-disable-line @typescript-eslint/no-explicit-any
async function db(): Promise<Db | null> {
  try { const { adminDb } = await import("@/lib/ai/guard"); return (await adminDb()) as unknown as Db; } catch { return null; }
}

export async function runPageSpeed(url: string, opts: { strategy?: "mobile" | "desktop"; categories?: string[]; timeoutMs?: number; fetchImpl?: typeof fetch; useDb?: boolean } = {}): Promise<PageSpeedOutcome> {
  const strategy = opts.strategy ?? "mobile";
  const key = cacheKey(url, strategy);
  const none = (status: "quota" | "unavailable"): PageSpeedOutcome => ({ status, message: status === "quota" ? QUOTA_MESSAGE : UNAVAILABLE_MESSAGE, lab: null, field: null, screenshot: null, measuredAt: null, cached: false, strategy });

  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return { ...hit.value, cached: true };
  const store = opts.useDb === false ? null : await db();
  if (store) {
    try {
      const { data } = await store.from("pagespeed_cache").select("result,measured_at").in("key", [key, "__quota_pause__"]);
      for (const row of (data ?? []) as { result: PageSpeedOutcome & { until?: number }; measured_at: string }[]) {
        if (row.result?.until) quotaPausedUntil = Math.max(quotaPausedUntil, row.result.until);
        else if (Date.now() - Date.parse(row.measured_at) < TTL_MS && row.result?.status === "ok") {
          mem.set(key, { at: Date.parse(row.measured_at), value: row.result });
          return { ...row.result, cached: true };
        }
      }
    } catch { /* cache is optional */ }
  }
  if (Date.now() < quotaPausedUntil) return none("quota");

  const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  api.searchParams.set("url", url);
  api.searchParams.set("strategy", strategy);
  for (const c of opts.categories ?? ["performance", "accessibility", "seo", "best-practices"]) api.searchParams.append("category", c);
  const apiKey = typeof process !== "undefined" ? process.env?.["PAGESPEED_API_KEY"] : undefined; // optional; keyless works
  if (apiKey) api.searchParams.set("key", apiKey);
  try {
    const res = await (opts.fetchImpl ?? fetch)(api.toString(), { signal: AbortSignal.timeout(opts.timeoutMs ?? 55_000) });
    const body = await res.json().catch(() => null);
    if (!res.ok) {
      if (isQuotaError(res.status, body)) {
        quotaPausedUntil = Date.now() + QUOTA_PAUSE_MS;
        if (store) { try { await store.from("pagespeed_cache").upsert({ key: "__quota_pause__", result: { until: quotaPausedUntil }, measured_at: new Date().toISOString() }); } catch { /* optional */ } }
        return none("quota");
      }
      return none("unavailable");
    }
    const out = parsePsi(body, strategy);
    if (!out) return none("unavailable");
    mem.set(key, { at: Date.now(), value: out });
    if (mem.size > 300) mem.clear();
    if (store) {
      try {
        await store.from("pagespeed_cache").upsert({ key, result: { ...out, screenshot: null }, measured_at: out.measuredAt ?? new Date().toISOString() });
        await store.from("pagespeed_cache").delete().lt("measured_at", new Date(Date.now() - 7 * 86400_000).toISOString()).neq("key", "__quota_pause__");
      } catch { /* optional */ }
    }
    return out;
  } catch {
    return none("unavailable");
  }
}

/** Reset in-memory state (tests). */
export function _resetPageSpeedForTests() { mem.clear(); quotaPausedUntil = 0; }
