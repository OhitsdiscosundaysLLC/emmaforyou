/**
 * Browser flow test for /proposal with /api/proposal mocked (no AI spend): missing-field messages + focus, radio
 * semantics, error + retry, private draft restore after reload, text export/copy, accept validation, start over,
 * axe and overflow at 390 px and 1280 px. Nothing is submitted to proposal_acceptances (the insert is intercepted).
 *   NODE_PATH=<dir with playwright, axe-core> node tests/browser/proposal.flow.mjs BASE
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const proposal = { title: "Growth plan for Test Salon", summary: "A test summary.", goals: ["More bookings"], challenges: ["Missed messages"], recommendedPlan: "Growth", planReason: "Fits the goals.", phases: [{ name: "Setup", when: "Week 1", deliverables: ["Booking page"] }], extras: [], measures: [{ metric: "Bookings", how: "Weekly count" }], nextSteps: ["Book a call"] };

async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce", permissions: ["clipboard-read", "clipboard-write"] });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" }); // protected Vercel previews
  let calls = 0; let inserts = 0;
  await page.route("**/api/proposal", async (r) => { calls++; if (calls === 1) return r.fulfill({ status: 503, json: { message: "Our AI tools are taking a short break." } }); await new Promise((s) => setTimeout(s, 500)); return r.fulfill({ json: { proposal, aiWritten: false } }); });
  await page.route("**/rest/v1/proposal_acceptances**", (r) => { inserts++; return r.fulfill({ status: 201, body: "" }); });
  await page.goto(`${BASE}/proposal`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});

  const build = page.getByRole("button", { name: "Build my proposal" });
  t(`${tag} build button is enabled before the form is complete (no silent disabled state)`, await build.isEnabled());
  await build.click();
  t(`${tag} every missing field is explained`, await page.locator('[role="alert"]', { hasText: "Before we can draft it" }).isVisible() && await page.locator("#pb-business-err").isVisible() && await page.locator("#pb-name-err").isVisible() && await page.locator("#pb-goals-err").isVisible());
  t(`${tag} focus moves to the first missing field`, await page.evaluate(() => document.activeElement?.getAttribute("placeholder")) === "e.g. Glow Studio");
  t(`${tag} no request sent while incomplete`, calls === 0);
  await page.getByPlaceholder("e.g. Glow Studio").fill("Test Salon");
  await page.getByPlaceholder("e.g. Ada Okafor").fill("Tester");
  await page.getByRole("checkbox", { name: "Get more enquiries" }).click();
  const radios = await page.getByRole("radiogroup", { name: "Do you have a website?" }).getByRole("radio").count();
  await page.getByRole("radio", { name: "Yes, but it's outdated" }).click();
  t(`${tag} website question is a radio group`, radios === 3 && (await page.getByRole("radio", { name: "Yes, but it's outdated" }).getAttribute("aria-checked")) === "true");
  // Draft survives a reload before sending.
  await page.reload({ waitUntil: "networkidle" });
  t(`${tag} answers restored from this browser after reload`, (await page.getByPlaceholder("e.g. Glow Studio").inputValue()) === "Test Salon" && await page.getByText(/were restored from this browser/).isVisible());
  await page.getByRole("button", { name: "Build my proposal" }).click();
  await page.locator('[role="alert"]', { hasText: "short break" }).waitFor();
  t(`${tag} server error shown with Try again`, await page.getByRole("button", { name: "Try again" }).isVisible());
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("heading", { name: "Growth plan for Test Salon" }).waitFor();
  t(`${tag} proposal shown with published price`, await page.getByText(/\$\d+\s*\/ month/).first().isVisible());
  await page.reload({ waitUntil: "networkidle" });
  t(`${tag} finished proposal restored after reload`, await page.getByRole("heading", { name: "Growth plan for Test Salon" }).isVisible());

  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download text (.md)" }).click()]);
  const md = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} text download named after the business, with price and sections`, d.suggestedFilename() === "proposal-test-salon.md" && md.includes("# Growth plan for Test Salon") && /\*\*Growth\*\*: \$\d+ \/ month/.test(md), d.suggestedFilename());
  await page.getByRole("button", { name: "Copy as text" }).click();
  t(`${tag} copy as text puts the proposal on the clipboard`, (await page.evaluate(() => navigator.clipboard.readText().catch(() => ""))).startsWith("# Growth plan for Test Salon"));

  await page.getByRole("button", { name: "Accept proposal" }).click();
  t(`${tag} accept explains what's missing instead of a silent disabled button`, await page.locator('[role="alert"]', { hasText: "To accept, please" }).isVisible() && inserts === 0);
  await page.locator("form", { hasText: "Ready to go?" }).locator("input[inputmode=tel]").fill("+234 800 000 0000");
  await page.locator("form", { hasText: "Ready to go?" }).locator('input[type="checkbox"]').check();
  await page.getByRole("button", { name: "Accept proposal" }).click();
  await page.getByText("Your acceptance is saved.").waitFor({ timeout: 15000 });
  t(`${tag} accepted (insert intercepted, nothing stored)`, inserts === 1);
  t(`${tag} no claim that Emmanuel was notified`, !(await page.getByText(/has been notified/).count()) && await page.getByText("Your acceptance is saved.").isVisible());

  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations on the proposal`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.getByRole("button", { name: "Start over" }).click();
  t(`${tag} start over clears the form and the stored draft`, (await page.getByPlaceholder("e.g. Glow Studio").inputValue()) === "" && (await page.evaluate(() => localStorage.getItem("efy_proposal_draft_v1")))?.includes('"business":""') !== false && !(await page.evaluate(() => localStorage.getItem("efy_proposal_draft_v1") ?? "")).includes("Test Salon"));
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
