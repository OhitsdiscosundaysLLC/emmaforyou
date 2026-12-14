/**
 * Browser flow test for Ask Emma (homepage inline chat) with /api/assistant and /api/assistant-escalate mocked:
 * retention disclosure, chat transcript download, escalation form explains what's missing and sends only with consent,
 * axe + overflow at 390 / 1280 px. Nothing is stored.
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
  let esc = 0; let escBody = null;
  await page.route("**/api/assistant", (r) => r.fulfill({ json: { reply: "We build custom booking apps. A person can confirm the price.", links: [], sources: [{ title: "App development", href: "/expertise/app-development" }], confidence: "low", escalate: true, handoff: null } }));
  await page.route("**/api/assistant-escalate", (r) => { esc++; escBody = JSON.parse(r.request().postData() || "{}"); return r.fulfill({ json: { ok: true, reply: "Thanks Test, your question is saved for the EmmaForYou team." } }); });
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  const box = page.getByLabel("Message Emma AI").first();
  await box.scrollIntoViewIfNeeded();
  t(`${tag} retention is disclosed next to the chat`, await page.locator("[data-chat-privacy]").first().getByText(/saved by EmmaForYou for up to 90 days/).isVisible());
  await box.fill("How much is a booking app for my salon?");
  await box.press("Enter");
  await page.getByText("We build custom booking apps").first().waitFor();
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download this chat" }).first().click()]);
  const txt = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} chat transcript downloads with sources`, txt.includes("You: How much is a booking app for my salon?") && txt.includes("Emma: We build custom booking apps") && txt.includes("https://www.emmaforyou.online/expertise/app-development"));
  await page.locator("[data-ask-escalate]").first().click();
  const form = page.locator("[data-ask-escalate-form]").first();
  await form.getByRole("button", { name: "Send my question" }).click();
  t(`${tag} escalation explains what's missing, nothing sent`, await form.getByText(/Please add your name, a valid email, the consent tick/).isVisible() && esc === 0);
  await form.getByPlaceholder("Your name").fill("Test");
  await form.getByPlaceholder("you@business.com").fill("test@example.com");
  await form.getByRole("button", { name: "Send my question" }).click();
  t(`${tag} still needs the consent tick`, await form.getByText(/the consent tick/).isVisible() && esc === 0);
  await form.locator('input[type="checkbox"]').check();
  await form.getByRole("button", { name: "Send my question" }).click();
  await page.getByText("your question is saved for the EmmaForYou team").first().waitFor();
  t(`${tag} sent once with consent (mocked, nothing stored)`, esc === 1 && escBody?.consent === true);
  t(`${tag} no claim that anyone was notified`, !(await page.getByText(/has been notified|will get back to you/).count()));
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("[data-chat-privacy]")?.closest("section, div[role=dialog], aside") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations in the chat`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
