/**
 * Browser flow test for /solutions/app-planner: idea + presets, move a feature between Version 1 and Later, private
 * restore, Markdown download split by phase, copy-failure message, hand-off to the prototype builder via
 * sessionStorage (idea never in the URL), axe + overflow at 390 / 1280 px. Nothing is sent.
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
  const urls = [];
  page.on("request", (q) => urls.push(q.url()));
  await page.goto(`${BASE}/solutions/app-planner`, { waitUntil: "networkidle" });
  const no = page.locator('[aria-label="Cookie choice"] button', { hasText: "No thanks" }); if (await no.count()) await no.click().catch(() => {});
  await page.getByLabel(/What is the app for/).fill("Salon booking and payments");
  await page.getByRole("button", { name: "Booking app", exact: true }).click();
  const pay = page.getByRole("group", { name: "When to build: Payment gateway integration" });
  t(`${tag} non-essential feature starts as Later`, (await pay.getByRole("button", { name: "Later" }).getAttribute("aria-pressed")) === "true");
  await pay.getByRole("button", { name: "Version 1" }).click();
  t(`${tag} moved to Version 1`, (await pay.getByRole("button", { name: "Version 1" }).getAttribute("aria-pressed")) === "true");
  await page.reload({ waitUntil: "networkidle" });
  t(`${tag} idea, ticks and phases restored from this browser`, (await page.getByLabel(/What is the app for/).inputValue()) === "Salon booking and payments" && (await page.getByRole("group", { name: "When to build: Payment gateway integration" }).getByRole("button", { name: "Version 1" }).getAttribute("aria-pressed")) === "true");
  const [d] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download (.md)" }).click()]);
  const md = fs.readFileSync(await d.path(), "utf8");
  t(`${tag} download splits Version 1 and Later`, md.includes("**The app:** Salon booking and payments") && md.indexOf("- [ ] Payment gateway integration") < md.indexOf("## Later") && md.indexOf("- [ ] Refunds and cancellation handling") > md.indexOf("## Later"));
  await page.addScriptTag({ content: AXE });
  const ax = await page.evaluate(async () => (await window.axe.run(document.querySelector("main") ?? document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] })).violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((x) => x.target.join(" ")) })));
  t(`${tag} axe: no WCAG A/AA violations`, ax.length === 0, ax);
  t(`${tag} no horizontal overflow`, (await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) <= 0);
  await page.evaluate(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("blocked")) }, configurable: true }); });
  await page.getByRole("button", { name: "Copy plan" }).click();
  t(`${tag} blocked copy is reported, not shown as Copied`, await page.getByText("Your browser blocked copying").isVisible());
  await page.getByRole("button", { name: "Build a clickable prototype of version 1" }).click();
  await page.waitForURL((u) => u.pathname === "/", { timeout: 20000 });
  await page.locator("#prototype-prompt").waitFor({ timeout: 20000 });
  await page.waitForFunction(() => (document.querySelector("#prototype-prompt")?.value ?? "").length > 0, null, { timeout: 15000 }).catch(() => {});
  const prompt = await page.locator("#prototype-prompt").inputValue();
  t(`${tag} prototype builder opens with the brief filled in`, prompt.startsWith("Salon booking and payments. Version 1 needs:") && prompt.includes("Payment gateway integration") && !prompt.includes("Refunds"), prompt.slice(0, 120));
  t(`${tag} app kind selected`, (await page.getByRole("radio", { checked: true }).first().innerText()).length > 0);
  t(`${tag} the idea never appeared in any URL`, !urls.some((u) => /Salon|booking%20and/i.test(u)) && !/Salon/i.test(page.url()), urls.filter((u) => /Salon/i.test(u)).slice(0, 3));
  t(`${tag} hand-off is single use`, (await page.evaluate(() => sessionStorage.getItem("efy_proto_handoff"))) === null);
  await browser.close();
}
for (const w of [390, 1280]) { try { await run(w); } catch (e) { t(`[${w}px] flow completed`, false, String(e).slice(0, 500)); } }
for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info).slice(0, 400)}` : ""}`);
const failed = R.filter((r) => !r[1]).length; console.log(`\n${R.length - failed}/${R.length} passed`); process.exit(failed ? 1 : 0);
