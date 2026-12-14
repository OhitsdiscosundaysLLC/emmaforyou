/**
 * Browser flow test for /growth-quiz (lead insert intercepted: nothing stored): keyboard-only answering with focus on
 * each question, change last answer, private resume after reload, ranked fixes with links to real pages, checklist
 * download, save needs a WhatsApp number, retake, axe + overflow at 390 / 1280 px.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const shows = (loc) => loc.waitFor({ timeout: 4000 }).then(() => true, () => false); // waits for the slide-in
const axe = async (page) => { await page.addScriptTag({ content: AXE }); return page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) }))); };
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  let saves = 0; let body = null;
  await page.route("**/rest/v1/quiz_results**", (r) => { saves++; body = JSON.parse(r.request().postData() || "{}"); return r.fulfill({ status: 201, body: "" }); });
  await page.goto(`${BASE}/growth-quiz`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  t(`${tag} intro axe clean`, (await axe(page)).length === 0);
  await page.getByRole("button", { name: /Start the quiz/ }).click();
  // Answer by keyboard only: Tab to Yes/No, Enter. Yes for 1,3,5; No for the rest.
  const plan = [true, false, true, false, true, false, false, false, false, false];
  for (let i = 0; i < 3; i++) {
    const focused = await page.evaluate(() => document.activeElement?.textContent ?? "");
    if (i === 0) t(`${tag} focus is on the question`, focused.includes("Question 1 of 10"), focused);
    await page.keyboard.press("Tab"); if (!plan[i]) await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await page.waitForFunction((n) => (document.activeElement?.textContent ?? "").includes(`Question ${n} of 10`), i + 2, { timeout: 4000 }).catch(() => {});
  }
  t(`${tag} focus moves to the next question`, (await page.evaluate(() => document.activeElement?.textContent ?? "")).includes("Question 4 of 10"));
  await page.getByRole("button", { name: "← Change last answer" }).click();
  t(`${tag} change last answer goes back one question`, await shows(page.getByText("Question 3 / 10")));
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await page.reload({ waitUntil: "networkidle" });
  t(`${tag} answers resume after reload (kept in this browser)`, await shows(page.getByText("Question 4 / 10")));
  t(`${tag} question axe clean`, (await axe(page)).length === 0, await axe(page));
  for (let i = 3; i < 10; i++) { await page.getByRole("button", { name: plan[i] ? "Yes" : "No", exact: true }).click(); await page.waitForTimeout(300); }
  await page.getByText("Your fixes, most important first").waitFor();
  const items = await page.locator("ol li").allInnerTexts();
  t(`${tag} 7 fixes, response speed first`, items.length === 7 && /Slow response/.test(items[0]), items.map((x) => x.slice(0, 30)));
  const hrefs = await page.locator("ol li a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  t(`${tag} each fix links to a site page`, hrefs.length === 7 && hrefs.every((h) => /^\/(services|expertise|solutions)\//.test(h)), hrefs);
  const statuses = [];
  for (const h of hrefs) statuses.push((await page.request.get(`${BASE}${h}`)).status());
  t(`${tag} every linked page answers 200`, statuses.every((s) => s === 200), statuses);
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download checklist" }).click()]);
  const md = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} checklist downloads with score and ranked fixes`, md.startsWith("# My digital growth score: 3/10") && md.includes("- [ ] Slow response time"));
  await page.getByRole("button", { name: "Send my result to EmmaForYou" }).click();
  t(`${tag} saving without a number explains why (nothing sent)`, await page.locator("#quiz-save-err").isVisible() && saves === 0);
  await page.getByLabel("WhatsApp number").fill("+234 800 000 0000");
  await page.getByRole("button", { name: "Send my result to EmmaForYou" }).click();
  await page.getByText("Result saved.").waitFor();
  t(`${tag} saved once (intercepted) with ranked 'No' answers`, saves === 1 && body?.score === 3 && Array.isArray(body?.no_questions) && body.no_questions[0] === 3, body);
  t(`${tag} results axe clean`, (await axe(page)).length === 0, await axe(page));
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.getByRole("button", { name: "Retake the quiz" }).click();
  t(`${tag} retake starts at question 1 and clears the stored answers`, await shows(page.getByText("Question 1 / 10")) && (await page.evaluate(() => localStorage.getItem("efy_quiz_v1"))) === null);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
