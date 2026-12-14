/**
 * Publishing tools: number fields can be cleared and retyped (cover page count, royalty inputs, readiness listing),
 * out-of-range values are explained and settle on blur; axe on each page. 390 / 1280 px.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const axe = async (page) => { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) }))); };
async function retype(loc, text) { await loc.click(); await loc.fill(""); await loc.pressSequentially(text); }
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  // Royalty calculator
  await page.goto(`${BASE}/publishing/royalty-calculator`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  const price = page.locator("main input[inputmode=decimal]").first();
  await retype(price, "4.99");
  t(`${tag} royalty: price retyped as typed`, (await price.inputValue()) === "4.99");
  await price.fill(""); await price.blur();
  t(`${tag} royalty: empty field settles to 0 on leaving`, (await price.inputValue()) === "0");
  t(`${tag} royalty page axe clean`, (await axe(page)).length === 0, await axe(page));
  // Cover designer: page count (print cover section)
  await page.goto(`${BASE}/publishing/cover-designer`, { waitUntil: "networkidle" });
  await page.getByRole("radio", { name: /Paperback wrap/ }).click(); // the page count belongs to the print cover
  if (await page.getByLabel(/Page count/).count()) {
    const pc = page.getByLabel(/Page count/).first();
    await retype(pc, "240");
    t(`${tag} cover: page count 240 types as 240 (was 1240 → 828)`, (await pc.inputValue()) === "240");
    await retype(pc, "900");
    t(`${tag} cover: over 828 explained`, await page.getByText("The highest value is 828; using 828.").isVisible());
    await pc.blur();
    t(`${tag} cover: settles at 828`, (await pc.inputValue()) === "828");
  } else t(`${tag} cover: page count field reachable`, false, "not found");
  t(`${tag} cover page axe clean`, (await axe(page)).length === 0, await axe(page));
  // Readiness checker: paperback pages may be empty
  await page.goto(`${BASE}/publishing/readiness-checker`, { waitUntil: "networkidle" });
  const pp = page.getByLabel("Paperback pages");
  if (await pp.count()) {
    await retype(pp, "180"); t(`${tag} readiness: pages typed`, (await pp.inputValue()) === "180");
    await pp.fill(""); await pp.blur(); t(`${tag} readiness: pages can stay empty`, (await pp.inputValue()) === "");
    const cats = page.getByLabel("Categories chosen"); await retype(cats, "3"); t(`${tag} readiness: categories typed`, (await cats.inputValue()) === "3");
  } else t(`${tag} readiness: fields reachable`, false, "not found");
  t(`${tag} readiness page axe clean`, (await axe(page)).length === 0, await axe(page));
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
