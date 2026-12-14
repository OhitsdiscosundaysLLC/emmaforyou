/**
 * Browser flow test for /email-generator with /api/email-sequence mocked and the lead insert intercepted (nothing is
 * stored, no AI spend): labels, toggles, showcase opt-in unticked + no publish call, edit in place, exports use the
 * edits, private draft restore without contact details, start over, axe + overflow at 390 / 1280 px.
 *   NODE_PATH=<dir with playwright, axe-core> node tests/browser/email.flow.mjs BASE
 */
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const R = []; const t = (n, ok, info) => R.push([n, !!ok, info]);
const emails = [1, 3, 5, 7, 10].map((d) => ({ day: d, subject: `Subject day ${d}`, preview: `Preview ${d}`, body: `Hi friend,\n\nBody for day ${d}.\n\nReply to book.\n\nBest,\nAda` }));
async function run(width) {
  const tag = `[${width}px]`;
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 768, hasTouch: width < 768, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (process.env.SHARE_QUERY) await page.goto(`${BASE}/?${process.env.SHARE_QUERY}`, { waitUntil: "load" });
  let leads = 0; let publishes = 0;
  await page.route("**/api/email-sequence", async (r) => { await new Promise((s) => setTimeout(s, 400)); return r.fulfill({ json: { aiWritten: true, emails, showcase: { content: { emails }, sig: "x" } } }); });
  await page.route("**/rest/v1/email_sequence_leads**", (r) => { leads++; return r.fulfill({ status: 201, body: "" }); });
  await page.route("**/api/showcase**", (r) => { publishes++; return r.fulfill({ status: 500, body: "" }); });
  await page.goto(`${BASE}/email-generator`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  t(`${tag} every field has a visible label`, await page.getByLabel("Your name", { exact: true }).isVisible() && await page.getByLabel("Business name", { exact: true }).isVisible() && await page.getByLabel("WhatsApp", { exact: true }).isVisible() && await page.getByLabel("Sequence goal", { exact: true }).isVisible());
  t(`${tag} saving of contact details is disclosed`, await page.getByText(/We save your name, business and contact details/).isVisible());
  const opt = page.locator('form input[type="checkbox"]').first();
  t(`${tag} showcase opt-in is not ticked by default`, (await opt.count()) === 1 && !(await opt.isChecked()));
  await page.getByLabel("Your name", { exact: true }).fill("Tester");
  await page.getByLabel("Business name", { exact: true }).fill("Test Kitchen");
  await page.getByLabel("Email", { exact: true }).fill("test@example.com");
  await page.getByLabel("WhatsApp", { exact: true }).fill("+234 800 000 0000");
  await page.getByRole("button", { name: "Warm" }).click();
  t(`${tag} tone buttons report their state`, (await page.getByRole("button", { name: "Warm" }).getAttribute("aria-pressed")) === "true" && (await page.getByRole("button", { name: "Friendly" }).getAttribute("aria-pressed")) === "false");
  await page.getByRole("button", { name: /Generate my sequence/ }).click();
  await page.getByText("Subject day 1", { exact: true }).waitFor();
  t(`${tag} lead insert intercepted (nothing stored) and nothing published`, leads === 1 && publishes === 0, { leads, publishes });
  await page.locator('[data-email-day="3"]').getByRole("button", { name: "Edit" }).click();
  const ed = page.locator('[data-email-editor="3"]');
  await ed.getByLabel("Subject").fill("My own subject");
  await ed.getByLabel("Email").fill("My own body text");
  await page.locator('[data-email-day="3"]').getByRole("button", { name: "Done" }).click();
  t(`${tag} edited email shows the change and an (edited) mark`, await page.getByText("My own subject").isVisible() && await page.locator('[data-email-day="3"]').getByText("(edited)").isVisible());
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download CSV" }).click()]);
  const csv = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} CSV export uses the edits`, csv.startsWith("﻿day,subject") && csv.includes('"My own subject"') && csv.includes('"My own body text"') && !csv.includes("Subject day 3"));
  await page.getByRole("button", { name: "WhatsApp version" }).click();
  t(`${tag} view switcher reports state`, (await page.getByRole("button", { name: "WhatsApp version" }).getAttribute("aria-pressed")) === "true");
  await page.reload({ waitUntil: "networkidle" });
  t(`${tag} draft with edits restored after reload`, await page.getByText("My own subject").isVisible());
  const stored = await page.evaluate(() => localStorage.getItem("efy_email_draft_v1") ?? "");
  t(`${tag} draft holds no email address or phone number`, stored.includes("Test Kitchen") && !stored.includes("test@example.com") && !stored.includes("800 000"));
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations (results)`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.getByRole("button", { name: "Start over" }).first().click();
  t(`${tag} start over clears the form and the draft`, (await page.getByLabel("Business name", { exact: true }).inputValue()) === "" && !(await page.evaluate(() => localStorage.getItem("efy_email_draft_v1") ?? "")).includes("Test Kitchen"));
  const ax2 = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations (form)`, ax2.length === 0, ax2);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
