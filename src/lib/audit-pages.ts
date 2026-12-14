/**
 * Website audit, "key pages" step: pure logic shared by the server handler and the page (tests:
 * tests/tools/audit-pages.spec.ts). Finds a site's important internal pages from its homepage, checks each page's
 * search and mobile basics, flags duplicates across pages, and builds CSV / Markdown exports.
 */
export type PageCheckStatus = "pass" | "warn" | "fail";
export interface PageCheck { id: string; label: string; status: PageCheckStatus; detail: string }
export interface Candidate { url: string; path: string; label: string; priority: number }
export interface PageResult {
  url: string; path: string; status: number; ok: boolean; error?: string;
  title: string; ms: number; kb: number; words: number; checks: PageCheck[];
}

const SKIP_PATH = /\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|mp4|mp3|webm|css|js|json|xml|txt|rss|atom|woff2?)$|\/(wp-admin|wp-login|wp-json|cart|checkout|account|login|signin|signup|register|my-account|feed|cdn-cgi|search)(\/|$)|\/tag\/|\/author\//i;
const PRIORITY: [RegExp, number, string][] = [
  [/\/(services?|what-we-do|solutions|treatments)(\/|$)/i, 9, "Services"],
  [/\/(pricing|prices|plans|packages|rates|fees)(\/|$)/i, 9, "Pricing"],
  [/\/(contact|contact-us|get-in-touch|find-us|locations?)(\/|$)/i, 9, "Contact"],
  [/\/(book|booking|appointments?|reservations?|order)(\/|$)/i, 8, "Booking"],
  [/\/(products?|shop|store|collections?|menu)(\/|$)/i, 8, "Products"],
  [/\/(about|about-us|our-story|team)(\/|$)/i, 7, "About"],
  [/\/(portfolio|work|projects|case-studies|gallery)(\/|$)/i, 6, "Portfolio"],
  [/\/(faq|faqs|help)(\/|$)/i, 5, "FAQ"],
  [/\/(blog|news|articles|insights)(\/|$)/i, 4, "Blog"],
  [/\/(privacy|terms|cookies|legal|refund|shipping|returns)/i, 1, "Policy"],
];

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)));
const sameSite = (a: string, b: string) => a.replace(/^www\./, "") === b.replace(/^www\./, "");

/** Same-site pages linked from the homepage, most important first (nav/header links and key sections). */
export function discoverPages(html: string, home: URL, limit = 30): Candidate[] {
  const navZone = (html.match(/<(nav|header)\b[\s\S]*?<\/\1>/gi) ?? []).join(" ");
  const out = new Map<string, Candidate>();
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u: URL;
    try { u = new URL(decode(m[1]), home); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || !sameSite(u.hostname, home.hostname)) continue;
    u.hash = ""; u.search = "";
    if (u.pathname.length > 1) u.pathname = u.pathname.replace(/\/+$/, "");
    const path = u.pathname || "/";
    if (path === "/" || path === home.pathname || SKIP_PATH.test(path)) continue;
    const key = u.toString();
    const text = decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 60);
    const rule = PRIORITY.find(([re]) => re.test(path));
    const inNav = navZone.includes(m[0]);
    const depth = path.split("/").filter(Boolean).length;
    const priority = (rule?.[1] ?? 3) + (inNav ? 3 : 0) - Math.max(0, depth - 1);
    const prev = out.get(key);
    if (!prev || prev.priority < priority) out.set(key, { url: key, path, label: text || rule?.[2] || path, priority });
  }
  return [...out.values()].sort((a, b) => b.priority - a.priority || a.path.length - b.path.length).slice(0, limit);
}

/** Validate a page the visitor typed: must be on the audited site. Accepts "/path" or a full same-site URL. */
export function samesitePage(input: string, home: URL): URL | null {
  const s = input.trim();
  if (!s || s.length > 500) return null;
  try {
    const u = new URL(s.startsWith("/") ? s : /^https?:\/\//i.test(s) ? s : `https://${s}`, home);
    if (!/^https?:$/.test(u.protocol) || !sameSite(u.hostname, home.hostname) || u.username || u.password) return null;
    u.hash = "";
    return u;
  } catch { return null; }
}

/** Search and mobile basics for one internal page. */
export function checkPage(html: string, headers: Headers | null, url: URL, status: number, ms: number): PageResult {
  const pick = (re: RegExp) => decode(html.match(re)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const meta = (name: string) => {
    const tag = (html.match(/<meta\b[^>]*>/gi) ?? []).find((t) => new RegExp(`\\b(name|property)\\s*=\\s*["']${name}["']`, "i").test(t));
    return decode(tag?.match(/\bcontent\s*=\s*["']([^"']*)["']/i)?.[1] ?? "").trim();
  };
  const title = pick(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const description = meta("description");
  const robots = `${meta("robots")} ${headers?.get("x-robots-tag") ?? ""}`.toLowerCase();
  const canonicalTag = (html.match(/<link\b[^>]*>/gi) ?? []).find((t) => /\brel\s*=\s*["']canonical["']/i.test(t)) ?? "";
  const canonical = canonicalTag.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
  const h1 = (html.match(/<h1\b/gi) ?? []).length;
  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const noAlt = imgs.filter((t) => !/\balt\s*=/i.test(t)).length;
  const text = html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ");
  const words = (decode(text).match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
  const kb = Math.round(new TextEncoder().encode(html).length / 1024);
  const checks: PageCheck[] = [];
  const add = (c: PageCheck) => checks.push(c);

  add({ id: "status", label: "Page loads", status: status === 200 ? "pass" : "fail", detail: status === 200 ? `Answered in ${(ms / 1000).toFixed(1)} s.` : `Answered with error ${status}.` });
  add({ id: "title", label: "Page title", status: !title ? "fail" : title.length < 15 || title.length > 65 ? "warn" : "pass", detail: !title ? "No title: search results will show something Google picks." : `"${title.slice(0, 70)}" (${title.length} characters${title.length > 65 ? "; may be cut off in search results" : title.length < 15 ? "; short titles miss search terms" : ""}).` });
  add({ id: "description", label: "Search description", status: !description ? "fail" : description.length < 50 || description.length > 160 ? "warn" : "pass", detail: !description ? "No meta description: Google will pick random text from the page." : `${description.length} characters${description.length > 160 ? " (likely cut off)" : description.length < 50 ? " (too short to persuade)" : ""}.` });
  add({ id: "h1", label: "One main heading (H1)", status: h1 === 1 ? "pass" : h1 === 0 ? "fail" : "warn", detail: h1 === 1 ? "Exactly one H1." : h1 === 0 ? "No H1: the page's main topic isn't marked up." : `${h1} H1 headings: pick one main heading.` });
  const noindex = /noindex/.test(robots);
  add({ id: "indexable", label: "Can appear in Google", status: noindex ? "fail" : "pass", detail: noindex ? "The page tells search engines not to index it (noindex)." : "Not blocked by a noindex tag." });
  let canonStatus: PageCheckStatus = "warn"; let canonDetail = "No canonical link: duplicates of this page may compete with it.";
  if (canonical) {
    try {
      const c = new URL(canonical, url);
      const same = c.hostname.replace(/^www\./, "") === url.hostname.replace(/^www\./, "") && c.pathname.replace(/\/$/, "") === url.pathname.replace(/\/$/, "");
      canonStatus = same ? "pass" : "warn";
      canonDetail = same ? "Canonical points to this page." : `Canonical points to another address (${c.pathname || "/"}), so Google may ignore this page.`;
    } catch { canonDetail = "Canonical link is malformed."; }
  }
  add({ id: "canonical", label: "Canonical link", status: canonStatus, detail: canonDetail });
  add({ id: "viewport", label: "Mobile viewport", status: /<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(html) ? "pass" : "fail", detail: /<meta\b[^>]*name\s*=\s*["']viewport["']/i.test(html) ? "Set for phones." : "No viewport tag: the page shows zoomed out on phones." });
  add({ id: "alt", label: "Image descriptions", status: imgs.length === 0 || noAlt === 0 ? "pass" : noAlt <= 2 ? "warn" : "fail", detail: imgs.length === 0 ? "No images in the page's HTML." : noAlt === 0 ? `All ${imgs.length} images have alt text.` : `${noAlt} of ${imgs.length} images have no alt text.` });
  add({ id: "content", label: "Enough text to rank", status: words >= 300 ? "pass" : words >= 120 ? "warn" : "fail", detail: `About ${words} words of text in the HTML${words < 120 ? " (thin: little for Google to understand)" : ""}.` });
  add({ id: "weight", label: "Page weight", status: kb <= 400 ? "pass" : kb <= 900 ? "warn" : "fail", detail: `${kb} KB of HTML.` });
  add({ id: "speed", label: "Server response", status: ms <= 1200 ? "pass" : ms <= 2500 ? "warn" : "fail", detail: `${(ms / 1000).toFixed(1)} s to receive the page.` });
  if (url.protocol === "https:" && /\b(src|href)\s*=\s*["']http:\/\//i.test(html.replace(/<a\b[^>]*>/gi, ""))) add({ id: "mixed", label: "Secure resources", status: "warn", detail: "Loads some files over plain http on a secure page (browsers may block them)." });
  return { url: url.toString(), path: url.pathname || "/", status, ok: status === 200, title, ms, kb, words, checks };
}

/** Flags titles and descriptions repeated across the checked pages (including the homepage). */
export function crossPageChecks(pages: PageResult[], home?: { title: string; description?: string; url: string }): { pagePath: string; check: PageCheck }[] {
  const all = [...pages.filter((p) => p.ok)];
  const out: { pagePath: string; check: PageCheck }[] = [];
  const byTitle = new Map<string, string[]>();
  for (const p of all) if (p.title) byTitle.set(p.title.toLowerCase(), [...(byTitle.get(p.title.toLowerCase()) ?? []), p.path]);
  if (home?.title) { const k = home.title.toLowerCase(); if (byTitle.has(k)) byTitle.set(k, ["/", ...(byTitle.get(k) ?? [])]); }
  for (const [, paths] of byTitle) if (paths.length > 1) for (const path of paths.filter((x) => x !== "/")) out.push({ pagePath: path, check: { id: "dup-title", label: "Unique title", status: "warn", detail: `Same title as ${paths.filter((x) => x !== path).join(", ")}: each page should describe itself.` } });
  return out;
}

export interface ExportInput { site: string; auditedAt: string; homeScore?: number; homeChecks?: { label: string; status: string; detail: string }[]; pages: PageResult[] }

export const csvCell = (v: unknown) => {
  const s = String(v ?? "");
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // no spreadsheet formula injection
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
/** One row per check: page, check, result, detail. Opens in Excel / Google Sheets. */
export function toCsv(r: ExportInput): string {
  const rows: unknown[][] = [["Page", "Check", "Result", "Detail"]];
  for (const c of r.homeChecks ?? []) rows.push(["/ (homepage)", c.label, c.status, c.detail]);
  for (const p of r.pages) {
    if (!p.ok) { rows.push([p.path, "Page loads", "fail", p.error ?? `Error ${p.status}`]); continue; }
    for (const c of p.checks) rows.push([p.path, c.label, c.status, c.detail]);
  }
  return "﻿" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

/** A prioritised fix list: failures first, then warnings, grouped by page. */
export function toMarkdown(r: ExportInput): string {
  const lines = [`# Website audit: ${r.site}`, "", `Checked ${new Date(r.auditedAt).toUTCString()} with the free EmmaForYou website audit.${typeof r.homeScore === "number" ? ` Homepage score: ${r.homeScore}/100.` : ""}`, "", "Automated checks only: they don't replace a manual review.", ""];
  const section = (name: string, items: { label: string; status: string; detail: string }[]) => {
    const fails = items.filter((c) => c.status === "fail"); const warns = items.filter((c) => c.status === "warn");
    lines.push(`## ${name}`, "");
    if (!fails.length && !warns.length) { lines.push("- No problems found.", ""); return; }
    for (const c of fails) lines.push(`- [ ] **Fix:** ${c.label}: ${c.detail}`);
    for (const c of warns) lines.push(`- [ ] Improve: ${c.label}: ${c.detail}`);
    lines.push("");
  };
  if (r.homeChecks?.length) section("Homepage", r.homeChecks);
  for (const p of r.pages) section(`${p.path}${p.title ? ` (${p.title.slice(0, 60)})` : ""}`, p.ok ? p.checks : [{ label: "Page loads", status: "fail", detail: p.error ?? `Error ${p.status}` }]);
  return lines.join("\n");
}

export const MAX_PAGES = 6;
