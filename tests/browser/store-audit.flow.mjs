/**
 * Browser flow test for the store audit (/ecommerce/grow) with /api/ecom-audit mocked: bare-domain input,
 * validation message, error + retry, priority order, expand all, PageSpeed lab labelling, downloads (no account),
 * print layout, axe and overflow — at 390 px and 1280 px.
 *   NODE_PATH=<dir with playwright, axe-core> node tests/browser/store-audit.flow.mjs BASE
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const F = (id, pass, severity, title) => ({ id, category: "seo", title, severity, pass, confidence: "observed", evidence: `Evidence for ${title}.`, affected: ["https://www.sample-shop.com/"], impact: "Impact text.", fix: `Fix for ${title}.`, steps: ["Step one", "Step two"], effort: "quick", verify: "Re-scan." });
const audit = {
  url: "https://sample-shop.com/", finalUrl: "https://www.sample-shop.com/", scannedAt: "2026-12-14T10:00:00.000Z",
  platform: { id: "shopify", name: "Shopify", kind: "store", signals: ["cdn.shopify.com"], connected: null },
  pages: [{ url: "https://www.sample-shop.com/", status: 200, ms: 400, kind: "home" }],
  pagespeed: { performance: 44, accessibility: 91, seo: 92, lcp: "4.2 s", measuredAt: "2026-12-14T09:58:00.000Z", cached: true },
  scores: { technical: 50, seo: 60, conversion: 70, product: -1 }, overall: 60,
  findings: [F("a", false, "low", "Low thing"), F("b", true, "high", "Passing thing"), F("c", false, "high", "Missing product schema"), F("d", false, "medium", "No returns info")],
  product: null, limits: ["Only the home page was checked."],
};

async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" }); // protected Vercel previews
  let calls = 0; let sent = null;
  await page.route("**/api/ecom-audit", async (r) => {
    calls++; sent = JSON.parse(r.request().postData() || "{}");
    if (calls === 1) return r.fulfill({ status: 503, json: { message: "The store took too long to answer." } });
    await new Promise((s) => setTimeout(s, 600));
    return r.fulfill({ json: { audit } });
  });
  await page.goto(`${BASE}/ecommerce/grow`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" });
  if (await no.count()) await no.click().catch(() => {});

  const input = page.locator("#store-url");
  await input.fill("my store.com"); await input.press("Enter");
  t(`${tag} invalid address explained (no request sent)`, await page.locator("#store-url-error").isVisible() && calls === 0 && (await input.getAttribute("aria-invalid")) === "true");
  await input.fill("sample-shop.com"); await input.press("Enter");
  await page.locator('[role="alert"]', { hasText: "took too long" }).waitFor();
  t(`${tag} bare domain accepted and normalised before sending`, sent?.url === "https://sample-shop.com/", sent);
  t(`${tag} server error shown with Try again`, await page.getByRole("button", { name: "Try again" }).isVisible());
  await page.getByRole("button", { name: "Try again" }).click();
  t(`${tag} progress shown while auditing`, await page.getByRole("status").filter({ hasText: "Auditing the store" }).isVisible().catch(() => false));
  await page.getByText("things to fix").waitFor();
  const titles = await page.locator("ul.space-y-2 > li button[aria-expanded] .min-w-0").allInnerTexts();
  t(`${tag} issues listed high → medium → low`, titles[0].startsWith("Missing product schema") && titles[1].startsWith("No returns info") && titles[2].startsWith("Low thing") && titles.length === 3, titles);
  t(`${tag} PageSpeed card says lab test and shows measured time + reuse`, await page.getByText("Google Lighthouse lab test (mobile)").isVisible() && await page.getByText(/not data from your real visitors/).isVisible() && await page.getByText(/reused from an earlier test/).isVisible());
  await page.getByRole("button", { name: "Expand all" }).click();
  t(`${tag} expand all opens every finding`, (await page.locator('ul.space-y-2 button[aria-expanded="true"]').count()) === 3);
  await page.getByRole("button", { name: "Collapse all" }).click();
  t(`${tag} collapse all closes them`, (await page.locator('ul.space-y-2 button[aria-expanded="true"]').count()) === 0);
  await page.getByRole("button", { name: "All checks" }).click();
  t(`${tag} 'All checks' adds passes at the end`, (await page.locator("ul.space-y-2 > li").last().innerText()).includes("Passing thing"));

  const grab = async (name) => { const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name }).click()]); return { name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), "utf8") }; };
  const csv = await grab("Fix list (CSV)");
  t(`${tag} CSV downloads without an account, priority first`, csv.name === "store-audit-sample-shop.com-2026-12-14.csv" && csv.text.split("\r\n")[1].startsWith("high,fix,seo,Missing product schema"), csv.name);
  const md = await grab("Checklist (Markdown)");
  t(`${tag} Markdown checklist downloads`, md.text.includes("## To fix (3)") && md.text.includes("not real-visitor data"));
  const js = await grab("Raw data (JSON)");
  t(`${tag} JSON downloads and parses`, JSON.parse(js.text).overall === 60);

  await page.emulateMedia({ media: "print" });
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.waitForTimeout(300);
  const pr = await page.evaluate(() => {
    const area = document.querySelector(".print-area");
    const vis = (el) => !!el && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).display !== "none";
    return { area: !!area, open: document.querySelectorAll('.print-area button[aria-expanded="true"]').length, formHidden: !vis(document.querySelector("#store-url")), downloadsHidden: !vis(document.querySelector('[aria-label="Download this audit"]')), findingsVisible: vis(document.querySelector(".print-area ul li")) };
  });
  t(`${tag} print: results area visible, every check expanded, form + buttons hidden`, pr.area && pr.open === 4 && pr.formHidden && pr.downloadsHidden && pr.findingsVisible, pr);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await page.emulateMedia({ media: "screen" });

  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations on the results page`, ax.length === 0, ax);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  t(`${tag} no horizontal overflow`, overflow <= 0, overflow);
  await page.screenshot({ path: `/tmp/store-audit-${width}.png` });
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 400)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
