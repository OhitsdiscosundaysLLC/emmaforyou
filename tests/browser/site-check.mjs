// Accessibility (axe-core + keyboard/focus/dialog checks), responsive layout and page-health checks for the
// public site, in real Chromium via Playwright. Free tools only; nothing here is a dependency of the app.
//
//   mkdir /tmp/t && cd /tmp/t && npm i playwright axe-core && npx playwright install --with-deps chromium
//   NODE_PATH=/tmp/t/node_modules node tests/browser/site-check.mjs https://www.emmaforyou.online /tmp/out [a11y|responsive|all]
//
// Writes <out>/report.json and viewport screenshots to <out>/shots/. Exit code 0 always: this reports, it doesn't
// gate (findings are triaged by severity in docs/testing/). Automated checks don't replace manual keyboard and
// screen-reader testing.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";

const require = createRequire(path.join(process.env.NODE_PATH ?? process.cwd(), "x.js"));
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const BASE = (process.argv[2] ?? "https://www.emmaforyou.online").replace(/\/$/, "");
const OUT = process.argv[3] ?? "/tmp/site-check";
const MODE = process.argv[4] ?? "all";
const SHARE = process.env.SHARE_QUERY ?? ""; // e.g. _vercel_share=… for protected previews (first request only)
fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });

export const PAGES = (process.env.PAGES ?? [
  "/", "/services", "/services/ai-automation", "/services/video-animation", "/expertise/2d-animation", "/website-design-lagos",
  "/blog", "/blog/nigerian-business-needs-website", "/blog/google-brings-direct-checkout-to-youtube-ads-what-shopify-sellers-should-check",
  "/contact", "/book", "/pricing", "/community", "/portfolio", "/portfolio/lagos-couture", "/showcase", "/showcase/7wpfKDHvToF8",
  "/website-audit", "/knowledge-base", "/about", "/dashboard",
].join(",")).split(",");
const WIDTHS = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440];
const slug = (p) => (p === "/" ? "home" : p.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-")).slice(0, 60);

async function settle(page) {
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(600);
}

/* ---------------------------------------------------------------- accessibility */
async function axe(page) {
  await page.evaluate(AXE);
  return page.evaluate(async () => {
    // eslint-disable-next-line no-undef
    const r = await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"] }, resultTypes: ["violations", "incomplete"] });
    const map = (v) => ({ id: v.id, impact: v.impact, help: v.help, tags: v.tags.filter((t) => /^wcag|best/.test(t)), count: v.nodes.length, nodes: v.nodes.slice(0, 4).map((n) => ({ target: n.target.join(" "), html: n.html.slice(0, 180), summary: (n.failureSummary || "").slice(0, 220) })) });
    return { violations: r.violations.map(map), incomplete: r.incomplete.filter((v) => v.id === "color-contrast").map(map) };
  });
}

async function headings(page) {
  return page.evaluate(() => {
    const hs = [...document.querySelectorAll("h1,h2,h3,h4,h5,h6")].filter((h) => h.offsetParent !== null || getComputedStyle(h).position === "fixed");
    const levels = hs.map((h) => ({ level: Number(h.tagName[1]), text: (h.innerText || "").trim().replace(/\s+/g, " ").slice(0, 70) }));
    const skips = [];
    for (let i = 1; i < levels.length; i++) if (levels[i].level > levels[i - 1].level + 1) skips.push(`${levels[i - 1].level}→${levels[i].level} at "${levels[i].text}"`);
    return { h1: levels.filter((l) => l.level === 1).length, h1Text: levels.filter((l) => l.level === 1).map((l) => l.text), skips: skips.slice(0, 6), total: levels.length, lang: document.documentElement.lang || null };
  });
}

/** Tab through the page: every stop must be visible and show a focus indicator; focus must not get lost or trapped. */
async function keyboard(page, stops = 40) {
  await page.evaluate(() => { window.scrollTo(0, 0); document.activeElement?.blur?.(); });
  const seen = []; const problems = [];
  for (let i = 0; i < stops; i++) {
    await page.keyboard.press("Tab");
    const s = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return { lost: true };
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none") || cs.textDecorationLine.includes("underline") && el.matches(":focus-visible") && false;
      const name = (el.getAttribute("aria-label") || el.innerText || el.getAttribute("title") || el.getAttribute("placeholder") || el.tagName).trim().replace(/\s+/g, " ").slice(0, 50);
      return { tag: el.tagName.toLowerCase(), name, ring, visible: r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.opacity !== "0", inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth, focusVisible: el.matches(":focus-visible") };
    });
    if (s.lost) { problems.push({ stop: i + 1, issue: "focus lost to <body>" }); continue; }
    seen.push(`${s.tag}:${s.name}`);
    if (!s.visible) problems.push({ stop: i + 1, issue: "focus on an invisible element", el: `${s.tag} "${s.name}"` });
    else if (!s.inView) problems.push({ stop: i + 1, issue: "focused element not scrolled into view", el: `${s.tag} "${s.name}"` });
    else if (!s.ring) problems.push({ stop: i + 1, issue: "no visible focus indicator (outline/box-shadow)", el: `${s.tag} "${s.name}"` });
  }
  const repeats = seen.length - new Set(seen).size;
  return { firstStops: seen.slice(0, 6), stops: seen.length, problems: problems.slice(0, 12), problemCount: problems.length, repeatedStops: repeats, possibleTrap: seen.length > 10 && new Set(seen).size <= 3 };
}

/** Mobile navigation and the search dialog: open, focus moves in, Escape closes, focus returns. */
async function dialogs(page) {
  // The site's own controls: the visible "Open menu" button (mobile) and the visible "Search the site" button.
  const out = {};
  // Decline the cookie notice first (it is a non-modal role="dialog" and would otherwise be mistaken for the menu).
  const consent = page.locator('[role="dialog"][aria-label="Cookie choice"] button').last();
  if (await consent.count() && await consent.isVisible()) { await consent.click(); await page.waitForTimeout(300); }
  const visible = async (sel) => { const all = page.locator(sel); for (let i = 0; i < await all.count(); i++) if (await all.nth(i).isVisible()) return all.nth(i); return null; };
  const state = (triggerSel) => page.evaluate((triggerSel) => {
    const ds = [...document.querySelectorAll('[role="dialog"]:not([aria-label="Cookie choice"])')].filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== "hidden");
    const d = ds[ds.length - 1] ?? null; const ae = document.activeElement;
    const btn = document.querySelector(triggerSel);
    const named = d ? (d.getAttribute("aria-label") || (d.getAttribute("aria-labelledby") && document.getElementById(d.getAttribute("aria-labelledby"))?.textContent?.trim()) || null) : null;
    return { dialogRole: d ? "dialog" : null, ariaModal: d?.getAttribute("aria-modal") ?? null, expanded: btn?.getAttribute("aria-expanded") ?? null, focusInside: !!(d && ae && d.contains(ae)), focused: ae ? `${ae.tagName.toLowerCase()}${ae.getAttribute("aria-label") ? `[${ae.getAttribute("aria-label")}]` : ""}` : null, accessibleName: named };
  }, triggerSel);
  const tabCycle = async () => { // Does Tab stay inside the open dialog for 25 presses?
    for (let i = 0; i < 25; i++) { await page.keyboard.press("Tab"); if (!(await page.evaluate(() => { const ds = [...document.querySelectorAll('[role="dialog"]:not([aria-label="Cookie choice"])')].filter((d) => d.getClientRects().length); const d = ds[ds.length - 1]; return !!(d && d.contains(document.activeElement)); }))) return false; }
    return true;
  };
  const closed = () => page.evaluate(() => ![...document.querySelectorAll('[role="dialog"]:not([aria-label="Cookie choice"])')].some((d) => d.getClientRects().length && getComputedStyle(d).visibility !== "hidden"));
  for (const [key, sel] of [["menu", 'button[aria-label="Open menu"]'], ["search", 'button[aria-label="Search the site"]']]) {
    const btn = await visible(sel);
    if (!btn) { out[key] = { notFound: true }; continue; }
    await btn.focus(); await page.keyboard.press("Enter"); await page.waitForTimeout(800);
    out[key] = await state(sel);
    out[key].focusTrapped = out[key].dialogRole ? await tabCycle() : false;
    await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    out[key].closedByEscape = await closed();
    out[key].focusReturned = await page.evaluate((sel) => { const ae = document.activeElement; return !!ae && ae.matches(sel); }, sel);
    if (!out[key].closedByEscape) { await page.keyboard.press("Escape"); await page.waitForTimeout(300); }
  }
  return out;
}

/* ---------------------------------------------------------------- page health and SEO */
async function health(page) {
  return page.evaluate(() => {
    const meta = (n) => document.querySelector(`meta[name="${n}"]`)?.getAttribute("content") ?? null;
    const res = performance.getEntriesByType("resource").map((e) => ({ name: e.name, size: e.encodedBodySize || e.transferSize || 0, type: e.initiatorType }));
    const nav = performance.getEntriesByType("navigation")[0];
    return {
      title: document.title, titleLen: document.title.length, description: meta("description"), robots: meta("robots"),
      canonical: document.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? null,
      htmlKb: nav ? Math.round((nav.encodedBodySize || nav.transferSize || 0) / 1024) : null,
      totalKb: Math.round(res.reduce((a, r) => a + r.size, 0) / 1024), requests: res.length,
      large: res.filter((r) => r.size > 250 * 1024).map((r) => ({ url: r.name.slice(0, 140), kb: Math.round(r.size / 1024), type: r.type })),
      imagesNoAlt: [...document.images].filter((i) => !i.hasAttribute("alt")).map((i) => i.currentSrc.slice(0, 100)).slice(0, 5),
      brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.currentSrc).map((i) => i.currentSrc.slice(0, 100)).slice(0, 5),
    };
  });
}

/* ---------------------------------------------------------------- responsive */
async function layout(page, width) {
  return page.evaluate((w) => {
    const vw = document.documentElement.clientWidth;
    const overflowPx = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - vw;
    const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if (ox !== "visible") return true; } return false; };
    const desc = (el) => `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 3).join(".") : ""}`;
    const wide = overflowPx > 1 ? [...document.querySelectorAll("body *")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.right > vw + 1 && getComputedStyle(el).position !== "fixed" && !clipped(el); }).slice(0, 6).map((el) => ({ el: desc(el), right: Math.round(el.getBoundingClientRect().right), text: (el.innerText || "").trim().slice(0, 40) })) : [];
    // WCAG 2.5.8 target size (minimum 24×24 CSS px); inline links inside running text are exempt.
    const interactive = [...document.querySelectorAll('a[href], button, input:not([type="hidden"]), select, textarea, [role="button"], summary')].filter((el) => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (!(r.width > 0 && r.height > 0) || cs.visibility === "hidden" || r.bottom < 0) return false;
      if (el.tagName === "A" && cs.display === "inline" && el.closest("p, li, dd, td, figcaption, label")) return false;
      return true;
    });
    const small = interactive.filter((el) => { const r = el.getBoundingClientRect(); return r.width < 24 || r.height < 24; });
    const tinyText = [...document.querySelectorAll("body *")].filter((el) => el.childNodes.length && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2) && el.offsetParent !== null && parseFloat(getComputedStyle(el).fontSize) < 12).length;
    const wideMedia = [...document.querySelectorAll("img, video, iframe, table, pre")].filter((el) => { const r = el.getBoundingClientRect(); return r.width > vw + 1 && !clipped(el); }).map(desc).slice(0, 4);
    return { width: w, overflowPx: Math.max(0, overflowPx), wide, smallTargets: small.length, smallSamples: small.slice(0, 5).map((el) => { const r = el.getBoundingClientRect(); return `${desc(el)} "${(el.getAttribute("aria-label") || el.innerText || "").trim().slice(0, 30)}" ${Math.round(r.width)}×${Math.round(r.height)}`; }), interactive: interactive.length, tinyText, wideMedia };
  }, width);
}

async function main() {
  const browser = await chromium.launch({ args: ["--no-sandbox"], ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  const report = { base: BASE, at: new Date().toISOString(), pages: {} };
  let first = true;
  const open = async (ctx, p) => {
    const page = await ctx.newPage();
    const errs = { console: [], pageErrors: [], failed: [], http: [] };
    page.on("console", (m) => { if (m.type() === "error") errs.console.push(m.text().slice(0, 200)); });
    page.on("pageerror", (e) => errs.pageErrors.push(String(e.message).slice(0, 200)));
    page.on("requestfailed", (r) => errs.failed.push(`${r.failure()?.errorText ?? "failed"} ${r.url().slice(0, 120)}`));
    page.on("response", (r) => { if (r.status() >= 400) errs.http.push(`${r.status()} ${r.url().slice(0, 120)}`); });
    const url = `${BASE}${p}${first && SHARE ? (p.includes("?") ? "&" : "?") + SHARE : ""}`; first = false;
    const resp = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 }).catch((e) => ({ status: () => 0, err: String(e) }));
    await settle(page);
    return { page, status: resp?.status?.() ?? 0, errs, headers: resp?.headers?.() ?? {} };
  };

  for (const p of PAGES) {
    const r = (report.pages[p] = { path: p });
    try {
      if (MODE === "all" || MODE === "a11y") {
        // Desktop: axe + headings + keyboard + health (reduced motion so animated reveals are in their final state).
        const dctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: "reduce", bypassCSP: true });
        const d = await open(dctx, p);
        r.status = d.status; r.xRobotsTag = d.headers["x-robots-tag"] ?? null;
        r.axeDesktop = await axe(d.page); r.headings = await headings(d.page); r.health = await health(d.page);
        r.keyboard = await keyboard(d.page); r.errors = d.errs;
        await dctx.close();
        // Mobile: axe + dialogs.
        const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: "reduce", bypassCSP: true });
        const m = await open(mctx, p);
        r.axeMobile = await axe(m.page); r.dialogs = await dialogs(m.page);
        await mctx.close();
      }
      if (MODE === "all" || MODE === "responsive") {
        r.layout = [];
        for (const w of WIDTHS) {
          const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, isMobile: w < 768, hasTouch: w < 1024, deviceScaleFactor: 1, reducedMotion: "reduce", bypassCSP: true });
          const o = await open(ctx, p);
          const l = await layout(o.page, w);
          l.status = o.status; l.jsErrors = o.errs.pageErrors.length;
          await o.page.screenshot({ path: path.join(OUT, "shots", `${slug(p)}-${w}.jpg`), type: "jpeg", quality: 55 });
          r.layout.push(l);
          await ctx.close();
        }
      }
    } catch (e) { r.error = String(e).slice(0, 300); }
    fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify(report, null, 1));
    console.log(`done ${p}`);
  }
  await browser.close();
  console.log("ALL DONE");
}
main();
