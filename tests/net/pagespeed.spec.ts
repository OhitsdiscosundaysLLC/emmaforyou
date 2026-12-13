/** Shared PageSpeed Insights module (src/lib/pagespeed.ts): keyless, quota-aware, cached, lab vs field kept apart. */
import { _resetPageSpeedForTests, isQuotaError, parsePsi, runPageSpeed } from "@/lib/pagespeed";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);

const LH = {
  fetchTime: "2026-12-13T10:00:00.000Z",
  categories: { performance: { score: 0.82 }, accessibility: { score: 0.95 }, seo: { score: 1 }, "best-practices": { score: 0.78 } },
  audits: { "largest-contentful-paint": { displayValue: "2.9 s" }, "cumulative-layout-shift": { displayValue: "0.02" }, "total-blocking-time": { displayValue: "120 ms" } },
};
const FIELD = { overall_category: "AVERAGE", metrics: { LARGEST_CONTENTFUL_PAINT_MS: { percentile: 2600, category: "FAST" }, INTERACTION_TO_NEXT_PAINT: { percentile: 240, category: "AVERAGE" }, CUMULATIVE_LAYOUT_SHIFT_SCORE: { percentile: 5, category: "FAST" } } };

async function main() {
  // Parsing: lab and field separate; page-level field data preferred; origin used only as labelled fallback.
  const a = parsePsi({ lighthouseResult: LH, loadingExperience: FIELD }, "mobile")!;
  t("lab scores parsed", a.lab?.performance === 82 && a.lab?.seo === 100 && a.lab?.lcp === "2.9 s");
  t("measuredAt is Google's fetchTime, not now", a.measuredAt === "2026-12-13T10:00:00.000Z");
  t("field data (page) parsed with p75 and category; CLS unscaled", a.field?.scope === "page" && a.field.lcp?.p75 === 2600 && a.field.inp?.category === "AVERAGE" && a.field.cls?.p75 === 0.05);
  const b = parsePsi({ lighthouseResult: LH, loadingExperience: { ...FIELD, origin_fallback: true }, originLoadingExperience: FIELD }, "mobile")!;
  t("origin fallback is labelled as whole-site data, never as page data", b.field?.scope === "origin");
  const c = parsePsi({ lighthouseResult: LH }, "mobile")!;
  t("no field data → null (not zeros)", c.field === null && c.lab !== null);
  t("no lighthouseResult → null", parsePsi({ error: {} }, "mobile") === null);

  t("quota: 429", isQuotaError(429, null));
  t("quota: RESOURCE_EXHAUSTED", isQuotaError(400, { error: { status: "RESOURCE_EXHAUSTED" } }));
  t("quota: rateLimitExceeded reason", isQuotaError(403, { error: { errors: [{ reason: "rateLimitExceeded" }] } }));
  t("not quota: 500", !isQuotaError(500, { error: { message: "backend" } }));

  // Keyless request, cache, quota pause — with a fake fetch (no network, no billing).
  const calls: string[] = [];
  const ok = (async (u: RequestInfo | URL) => { calls.push(String(u)); return new Response(JSON.stringify({ lighthouseResult: LH, loadingExperience: FIELD }), { status: 200 }); }) as typeof fetch;
  _resetPageSpeedForTests();
  delete process.env.PAGESPEED_API_KEY;
  const r1 = await runPageSpeed("https://example.com/", { fetchImpl: ok, useDb: false });
  t("keyless request works (no key parameter sent)", r1.status === "ok" && !/[?&]key=/.test(calls[0] ?? ""), calls[0]);
  t("fresh result is not marked cached", r1.cached === false);
  const r2 = await runPageSpeed("https://example.com/#x", { fetchImpl: ok, useDb: false });
  t("repeat within 12 h is served from cache, marked cached, original measuredAt kept", r2.cached === true && r2.measuredAt === r1.measuredAt && calls.length === 1);
  const r3 = await runPageSpeed("https://example.com/", { strategy: "desktop", fetchImpl: ok, useDb: false });
  t("mobile and desktop cached separately", r3.cached === false && calls.length === 2 && /strategy=desktop/.test(calls[1]));

  _resetPageSpeedForTests();
  const qcalls: string[] = [];
  const quota = (async (u: RequestInfo | URL) => { qcalls.push(String(u)); return new Response(JSON.stringify({ error: { code: 429, status: "RESOURCE_EXHAUSTED" } }), { status: 429 }); }) as typeof fetch;
  const q1 = await runPageSpeed("https://a.example.com/", { fetchImpl: quota, useDb: false });
  t("quota exhaustion → status quota with a plain message, no scores", q1.status === "quota" && q1.lab === null && /quota/i.test(q1.message ?? ""));
  const q2 = await runPageSpeed("https://b.example.com/", { fetchImpl: quota, useDb: false });
  t("after quota, further calls pause (no request sent)", q2.status === "quota" && qcalls.length === 1);

  _resetPageSpeedForTests();
  const down = (async () => new Response("oops", { status: 500 })) as unknown as typeof fetch;
  const d1 = await runPageSpeed("https://c.example.com/", { fetchImpl: down, useDb: false });
  t("server error → unavailable (not quota), no scores", d1.status === "unavailable" && d1.lab === null);
  const thrown = (async () => { throw new Error("network"); }) as unknown as typeof fetch;
  t("network failure → unavailable, never throws", (await runPageSpeed("https://d.example.com/", { fetchImpl: thrown, useDb: false })).status === "unavailable");

  process.env.PAGESPEED_API_KEY = "test-key";
  _resetPageSpeedForTests();
  const kcalls: string[] = [];
  await runPageSpeed("https://e.example.com/", { fetchImpl: (async (u: RequestInfo | URL) => { kcalls.push(String(u)); return new Response(JSON.stringify({ lighthouseResult: LH }), { status: 200 }); }) as typeof fetch, useDb: false });
  t("optional key is used when configured", /[?&]key=test-key/.test(kcalls[0] ?? ""));
  delete process.env.PAGESPEED_API_KEY;

  for (const [n, ok2, info] of R) if (!ok2) console.log("FAIL", n, JSON.stringify(info ?? null)?.slice(0, 300));
  console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
  if (R.some((r) => !r[1])) process.exit(1);
}
main();
