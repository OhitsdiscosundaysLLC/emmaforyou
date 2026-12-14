/**
 * Browser flow test for the website audit's "Check your key pages" step (src/components/tools/AuditKeyPages.tsx).
 * The two APIs are mocked so the test needs no outbound network: it checks the visitor workflow (find → choose →
 * validate → check → results → CSV/Markdown/JSON downloads, error + loading states, keyboard use, axe) on desktop
 * and phone widths. Run against any build:  NODE_PATH=<dir with playwright, axe-core> node tests/browser/audit-pages.flow.mjs BASE
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");

const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const HOME = "https://www.sample-bakery.com/";
const audit = {
  url: HOME, finalUrl: HOME, fetchedAt: "2026-12-14T09:00:00.000Z", responseMs: 420, pageKb: 80, title: "Sample Bakery", score: 64,
  pillars: { speed: 60, seo: 70, mobile: 80, conversion: 50, trust: 60 },
  checks: [{ id: "title", pillar: "seo", label: "Page title", status: "pass", detail: "Good title." }, { id: "wa", pillar: "conversion", label: "WhatsApp button", status: "fail", detail: "No WhatsApp link." }],
  vitals: null, screenshot: null, speed: { status: "quota", message: "Google's free speed test has reached its daily limit.", measuredAt: null, cached: false, field: null },
  headline: "A solid start with clear fixes", summary: "Test summary.", priorities: [], aiWritten: false,
};
const pages = [
  { url: "https://www.sample-bakery.com/menu", path: "/menu", label: "Menu", priority: 11 },
  { url: "https://www.sample-bakery.com/contact", path: "/contact", label: "Contact", priority: 12 },
  { url: "https://www.sample-bakery.com/about", path: "/about", label: "About", priority: 10 },
];
const result = (url, extra = {}) => ({ url, path: new URL(url).pathname, status: 200, ok: true, title: "Page", ms: 300, kb: 40, words: 400,
  checks: [{ id: "title", label: "Page title", status: "pass", detail: "Fine." }, { id: "description", label: "Search description", status: "fail", detail: "No meta description: Google will pick random text from the page." }], ...extra });

async function run(width) {
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" }); // protected Vercel previews
  const tag = `[${width}px]`;
  const posts = [];
  page.on("request", (q) => { if (q.method() !== "GET") posts.push(new URL(q.url()).pathname); });
  let checkCalls = 0; let failNextCheck = true; let lastBody = null;
  await page.route("**/api/audit", (r) => r.fulfill({ json: audit }));
  await page.route("**/api/audit-pages", async (r) => {
    const body = JSON.parse(r.request().postData() || "{}"); lastBody = body;
    if (body.action === "discover") { await new Promise((s) => setTimeout(s, 400)); return r.fulfill({ json: { site: HOME, pages, suggested: pages.slice(0, 2).map((p) => p.url) } }); }
    checkCalls++;
    if (failNextCheck) { failNextCheck = false; return r.fulfill({ status: 429, json: { message: "You've used your page checks for this hour. Try again later." } }); }
    await new Promise((s) => setTimeout(s, 500));
    return r.fulfill({ json: { site: HOME, checkedAt: "2026-12-14T09:05:00.000Z", pages: body.pages.map((u) => u.endsWith("/gone") ? { ...result(u), ok: false, status: 404, error: "The page answered with error 404.", checks: [] } : result(u)) } });
  });
  await page.goto(`${BASE}/website-audit`, { waitUntil: "load" });
  const consent = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" });
  if (await consent.count()) await consent.click();
  await page.fill("#audit-url", "sample-bakery.com");
  await page.keyboard.press("Enter");
  await page.getByRole("heading", { name: "Check your key pages" }).waitFor({ timeout: 20000 });
  t(`${tag} step 2 appears under the homepage report`, true);

  // Discover (keyboard only)
  const findBtn = page.getByRole("button", { name: "Find my key pages" });
  await findBtn.focus(); await page.keyboard.press("Enter");
  t(`${tag} loading state is announced`, await page.getByRole("status").filter({ hasText: "Reading the links" }).isVisible());
  await page.getByText("Pages to check").waitFor();
  const boxes = page.locator('input[type="checkbox"]').filter({ has: page.locator("xpath=.") });
  const checked = await page.locator('fieldset input[type="checkbox"]:checked').count();
  t(`${tag} discovered pages listed with suggestions pre-selected`, (await page.locator("fieldset li").count()) === 3 && checked === 2, { checked });

  // Validation of a typed page
  await page.fill('input[placeholder="/contact"]', "https://competitor.com/pricing");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  const alert = page.locator('[role="alert"]').filter({ hasText: "Enter a page on www.sample-bakery.com" });
  t(`${tag} another site's page is refused with a clear message`, await alert.isVisible());
  t(`${tag} input marked invalid and described by the error`, (await page.getAttribute('input[placeholder="/contact"]', "aria-invalid")) === "true" && Boolean(await page.getAttribute('input[placeholder="/contact"]', "aria-describedby")));
  await page.fill('input[placeholder="/contact"]', "/gone");
  await page.keyboard.press("Enter");
  t(`${tag} a same-site path is added and selected`, (await page.locator('fieldset input[type="checkbox"]:checked').count()) === 3 && !(await alert.isVisible()));

  // Error from the server, then success
  await page.getByRole("button", { name: /^Check 3 pages$/ }).click();
  const err = page.locator('[role="alert"]').filter({ hasText: "used your page checks" });
  await err.waitFor();
  t(`${tag} server error shown and choices kept`, (await page.locator('fieldset input[type="checkbox"]:checked').count()) === 3);
  await page.getByRole("button", { name: /^Check 3 pages$/ }).click();
  t(`${tag} button shows progress while checking`, await page.getByRole("button", { name: /Checking 3 pages/ }).isVisible().catch(() => false));
  await page.getByText(/Checked 3 pages:/).waitFor();
  t(`${tag} only the audited site's pages were sent`, lastBody?.pages?.every((u) => u.startsWith("https://www.sample-bakery.com/")) && lastBody.pages.length === 3, lastBody);
  t(`${tag} summary counts are right (fails incl. unreachable page)`, await page.getByText("Checked 3 pages: 3 to fix, 0 to improve, 2 passed.").isVisible());
  t(`${tag} unreachable page explained`, await page.getByText("The page answered with error 404.").first().isVisible());
  t(`${tag} each result has text status for screen readers`, (await page.locator("details .sr-only", { hasText: "Fix:" }).count()) >= 2);

  // Exports
  const grab = async (name) => { const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name }).click()]); const p = await d.path(); return { name: d.suggestedFilename(), text: fs.readFileSync(p, "utf8") }; };
  const csv = await grab("Fix list (CSV)");
  t(`${tag} CSV downloads with a dated name and every row`, /^website-audit-sample-bakery\.com-2026-12-14\.csv$/.test(csv.name) && csv.text.includes("/menu,Search description,fail") && csv.text.includes("/ (homepage),WhatsApp button,fail") && csv.text.includes("/gone,Page loads,fail"), csv.name);
  const md = await grab("Checklist (Markdown)");
  t(`${tag} Markdown checklist downloads`, md.name.endsWith(".md") && md.text.includes("- [ ] **Fix:** Search description"));
  const js = await grab("Raw data (JSON)");
  let parsed = null; try { parsed = JSON.parse(js.text); } catch {}
  t(`${tag} JSON downloads and parses`, parsed?.pages?.length === 3 && parsed.homepage.score === 64);

  // Nothing published or saved by this step
  const other = posts.filter((u) => !/^\/api\/(audit|audit-pages)$/.test(u) && !/^\/api\/(track|events?)$/.test(u));
  t(`${tag} no showcase, share or save calls were made (only the audit APIs and analytics)`, other.every((u) => u === "/rest/v1/site_events" || u === "/rest/v1/rpc/site_live_settings" || u === "/cdn-cgi/rum" /* Cloudflare edge analytics beacon on the live domain */), { posts });
  // axe on the finished step
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector('section[aria-labelledby]:has(h3)') ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes[0]?.target })));
  t(`${tag} axe: no WCAG A/AA violations in the step`, ax.length === 0, ax);
  // Phone layout: no horizontal overflow
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  t(`${tag} no horizontal overflow`, overflow <= 0, overflow);
  await page.getByRole("heading", { name: "Check your key pages" }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `/tmp/audit-pages-${width}.png`, fullPage: false });
  t(`${tag} check API called twice (error + retry)`, checkCalls === 2, checkCalls);
  await browser.close();
}

for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 400)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 300)}` : ""}`);
const failed = R.filter((r) => !r[1]).length;
console.log(`\n${R.length - failed}/${R.length} passed`);
process.exit(failed ? 1 : 0);
