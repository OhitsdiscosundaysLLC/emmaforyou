/**
 * Browser flow test for /goal-planner with /api/goal-plan mocked (fixture = the rule-based fallback plan): explained
 * validation, error + retry, ticks and weekly notes saved privately, resume, checklist download/copy, showcase box
 * unticked and nothing published, axe + overflow at 390 / 1280 px.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const plan = JSON.parse(fs.readFileSync(new URL("./fixtures-goal-plan.json", import.meta.url), "utf8"));
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const axe = async (page) => { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) }))); };
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  let calls = 0; let publishes = 0;
  await page.route("**/api/goal-plan", async (r) => { calls++; if (calls === 1) return r.fulfill({ status: 503, json: { message: "Our AI tools are taking a short break." } }); return r.fulfill({ json: { plan, aiWritten: false } }); });
  await page.route("**/api/showcase**", (r) => { publishes++; return r.fulfill({ status: 500, body: "" }); });
  await page.goto(`${BASE}/goal-planner`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  const build = page.getByRole("button", { name: "Build my 90-day plan" });
  t(`${tag} build button enabled (no silent disabled state)`, await build.isEnabled());
  t(`${tag} showcase box unticked by default`, !(await page.locator("form input[type=checkbox]").first().isChecked()));
  await build.click();
  t(`${tag} short goal explained and focused, nothing sent`, await page.locator("#goal-err").isVisible() && calls === 0 && (await page.evaluate(() => document.activeElement?.tagName)) === "TEXTAREA");
  await page.locator("textarea").first().fill("Get 10 paying clients");
  await build.click();
  await page.getByRole("button", { name: "Try again" }).waitFor();
  await page.getByRole("button", { name: "Try again" }).click();
  await page.locator("#plan-heading").waitFor();
  t(`${tag} plan shown after retry; nothing published`, calls === 2 && publishes === 0);
  const firstBox = page.locator("#goal-plan ol input[type=checkbox]").first();
  await firstBox.check();
  await page.getByLabel("My notes for week 1", { exact: true }).fill("Sent 5 DMs");
  await page.reload({ waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Continue my plan" }).click();
  await page.locator("#plan-heading").waitFor();
  t(`${tag} tick and note restored from this browser`, await page.locator("#goal-plan ol input[type=checkbox]").first().isChecked() && (await page.getByLabel("My notes for week 1", { exact: true }).inputValue()) === "Sent 5 DMs");
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download checklist (.md)" }).click()]);
  const md = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} checklist has the tick and the note`, md.includes(`- [x] ${plan.weeks[0].actions[0]}`) && md.includes("Notes: Sent 5 DMs"));
  await page.getByRole("button", { name: "Copy as checklist" }).click();
  t(`${tag} copy as checklist`, (await page.evaluate(() => navigator.clipboard.readText().catch(() => ""))).startsWith(`# ${plan.headline}`));
  const ax = await axe(page);
  t(`${tag} axe: no WCAG A/AA violations`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
