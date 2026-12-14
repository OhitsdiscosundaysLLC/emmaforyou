/**
 * Browser flow test for /roi-calculator: number fields can be cleared and retyped, out-of-range values are explained,
 * blur settles empty fields, and the month-by-month CSV downloads. 390 px and 1280 px, axe + overflow.
 *   NODE_PATH=<dir with playwright, axe-core> node tests/browser/roi.flow.mjs BASE
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  await page.goto(`${BASE}/roi-calculator`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  const enq = page.getByLabel("Enquiries per month");
  await enq.click(); await enq.fill("");
  t(`${tag} a field can be emptied while typing`, (await enq.inputValue()) === "");
  await enq.pressSequentially("35");
  t(`${tag} retyping gives the typed number, not 035`, (await enq.inputValue()) === "35");
  const missed = page.getByLabel("Enquiries missed or answered late");
  await missed.fill("150");
  t(`${tag} out-of-range value explained`, await page.getByText("The highest value is 100; using 100.").isVisible() && (await missed.getAttribute("aria-invalid")) === "true");
  await missed.blur();
  t(`${tag} on leaving the field it settles on the allowed value`, (await missed.inputValue()) === "100" && !(await page.getByText("The highest value is 100").count()));
  await enq.fill(""); await enq.blur();
  t(`${tag} an empty field becomes 0 when you leave it`, (await enq.inputValue()) === "0");
  await enq.fill("80"); await enq.blur(); await missed.fill("35"); await missed.blur();
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Month by month (CSV)" }).click()]);
  const csv = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} month-by-month CSV downloads`, /^roi-estimate-(6|12)-months-[A-Z]{3}\.csv$/.test(d.suggestedFilename()) && csv.includes("Cumulative net") && csv.includes("Not a promise of results."), d.suggestedFilename());
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector(".roi") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations in the calculator`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
