/**
 * Browser flow test for /smart-contract-check with /api/contract-check mocked: short-input message, secret warning
 * blocks sending until confirmed, findings sorted by severity, Markdown report download, axe + overflow.
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const report = { summary: "Reentrancy in withdraw.", risk: "critical", contracts: ["SimpleVault"], compiler: "^0.8.20", findings: [
  { title: "Owner can be changed by anyone", severity: "high", location: "SimpleVault.setOwner", description: "d", recommendation: "Add onlyOwner." },
  { title: "Reentrancy", severity: "critical", location: "SimpleVault.withdraw", description: "d", recommendation: "Update balance before the call." },
  { title: "Floating pragma", severity: "low", location: "pragma", description: "d", recommendation: "Pin the version." }], gas: [], good: [], aiWritten: false };
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  let calls = 0;
  await page.route("**/api/contract-check", (r) => { calls++; return r.fulfill({ json: report }); });
  await page.goto(`${BASE}/smart-contract-check`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  await page.getByRole("button", { name: "Check my contract" }).click();
  t(`${tag} empty input explained, nothing sent`, await page.getByText("Paste at least 40 characters").isVisible() && calls === 0);
  t(`${tag} page says where the code goes`, await page.getByText(/sent to our server and, when available, to our AI provider/).isVisible());
  await page.getByRole("button", { name: "Try a sample contract" }).click();
  await page.locator("#sol").press("End");
  await page.locator("#sol").evaluate((el) => { const v = el.value + '\n// deploy: const PRIVATE_KEY = "0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";'; const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set; setter.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); });
  await page.getByRole("button", { name: "Check my contract" }).click();
  t(`${tag} secret warning shown with line, nothing sent`, await page.locator("[data-secret-warning]").isVisible() && await page.getByText(/A private key on line \d+/).isVisible() && calls === 0);
  await page.getByRole("button", { name: "It's not a secret, check anyway" }).click();
  await page.locator("#contract-heading").waitFor();
  t(`${tag} sent only after confirming`, calls === 1);
  const titles = await page.locator("#contract-report ol > li p.font-semibold").allInnerTexts();
  t(`${tag} findings sorted critical → low`, titles.join("|") === "Reentrancy|Owner can be changed by anyone|Floating pragma", titles);
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Download report/ }).click()]);
  const md = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} Markdown report downloads`, d.suggestedFilename() === "contract-check-SimpleVault.md" && md.includes("[CRITICAL] Reentrancy") && md.includes("not a security audit"));
  t(`${tag} footer uses the live domain`, await page.getByText("By EmmaForYou · www.emmaforyou.online").isVisible());
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
