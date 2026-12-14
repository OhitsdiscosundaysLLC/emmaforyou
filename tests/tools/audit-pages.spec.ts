/** Website audit "key pages" step: discovery, same-site validation, page checks, exports and the API handler. */
import { checkPage, crossPageChecks, discoverPages, samesitePage, toCsv, toMarkdown, type PageResult } from "@/lib/audit-pages";
import { handleAuditPages } from "@/lib/ai/audit-pages-handler";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const home = new URL("https://www.shop.example/");

const HOME = `<html><head><title>Shop</title></head><body>
<header><nav><a href="/services">Our services</a><a href="/pricing/">Pricing</a><a href="https://shop.example/contact">Contact us</a></nav></header>
<main><a href="/blog/post-1">A post</a><a href="/about">About</a><a href="/wp-admin/">Admin</a><a href="/logo.png">Logo</a>
<a href="https://other.example/x">Elsewhere</a><a href="mailto:a@b.c">Mail</a><a href="#top">Top</a><a href="/services?ref=x#y">Services again</a>
<a href="/">Home</a><a href="/privacy">Privacy</a></main></body></html>`;

async function main() {
  // Discovery
  const d = discoverPages(HOME, home);
  const paths = d.map((c) => c.path);
  t("finds same-site pages (www and bare host both count)", paths.includes("/services") && paths.includes("/contact") && paths.includes("/pricing"), paths);
  t("skips other sites, files, admin, mailto, fragments and the homepage", !paths.some((p) => /wp-admin|logo|^\/$|x$/.test(p)) && !d.some((c) => c.url.includes("other.example")), paths);
  t("de-duplicates query/hash/trailing-slash variants", paths.filter((p) => p === "/services").length === 1 && paths.filter((p) => p === "/pricing").length === 1);
  t("nav service/pricing/contact pages rank above blog posts and policies", paths.indexOf("/contact") < paths.indexOf("/blog/post-1") && paths.indexOf("/services") < paths.indexOf("/privacy"), paths);
  t("uses link text as the label", d.find((c) => c.path === "/services")?.label === "Our services");

  // Same-site validation of typed pages
  t("accepts a path", samesitePage("/contact", home)?.toString() === "https://www.shop.example/contact");
  t("accepts the bare host form of the same site", samesitePage("https://shop.example/a", home) !== null);
  t("accepts a host-without-scheme on the same site", samesitePage("www.shop.example/b", home)?.pathname === "/b");
  t("rejects another site", samesitePage("https://evil.example/", home) === null);
  t("rejects look-alike hosts", samesitePage("https://www.shop.example.evil.example/", home) === null && samesitePage("https://shop.example@evil.example/", home) === null);
  t("rejects credentials and odd schemes", samesitePage("https://u:p@www.shop.example/", home) === null && samesitePage("javascript:alert(1)", home) === null && samesitePage("ftp://www.shop.example/", home) === null);
  t("rejects empty and over-long input", samesitePage("  ", home) === null && samesitePage("/" + "a".repeat(600), home) === null);
  t("protocol-relative to another host is rejected", samesitePage("//evil.example/x", home) === null);

  // Page checks
  const good = `<html><head><title>Website design in Lagos | Shop</title><meta name="description" content="${"Fast, mobile-first websites for small businesses in Lagos with WhatsApp booking built in. ".slice(0, 120)}">
<meta name="viewport" content="width=device-width"><link rel="canonical" href="https://www.shop.example/services"></head><body><h1>Services</h1><img src="a.webp" alt="x">${"<p>word </p>".repeat(320)}</body></html>`;
  const g = checkPage(good, new Headers(), new URL("https://www.shop.example/services"), 200, 400);
  const st = (r: PageResult, id: string) => r.checks.find((c) => c.id === id)?.status;
  t("healthy page passes every check", g.checks.every((c) => c.status === "pass"), g.checks.filter((c) => c.status !== "pass"));
  const bad = `<html><head><meta name="robots" content="noindex"><link rel="canonical" href="https://www.shop.example/other"></head><body><h1>a</h1><h1>b</h1><img src=x><img src=y><img src=z><p>short</p></body></html>`;
  const b = checkPage(bad, new Headers(), new URL("https://www.shop.example/thin"), 200, 3000);
  t("missing title/description fail", st(b, "title") === "fail" && st(b, "description") === "fail");
  t("noindex fails; also via X-Robots-Tag header", st(b, "indexable") === "fail" && st(checkPage(good, new Headers({ "x-robots-tag": "noindex" }), new URL("https://www.shop.example/services"), 200, 100), "indexable") === "fail");
  t("two H1s warn, missing viewport fails, 3 images without alt fail", st(b, "h1") === "warn" && st(b, "viewport") === "fail" && st(b, "alt") === "fail");
  t("canonical to another page warns", st(b, "canonical") === "warn");
  t("thin text and slow response flagged", st(b, "content") === "fail" && st(b, "speed") === "fail");
  t("script/style text isn't counted as words", checkPage(`<script>${"var a = 1; ".repeat(500)}</script><p>hi</p>`, null, new URL("https://www.shop.example/x"), 200, 10).words < 5);

  // Cross-page
  const dup = crossPageChecks([{ ...g, path: "/a", title: "Shop" }, { ...g, path: "/b", title: "shop" }, { ...g, path: "/c", title: "Unique" }], { title: "Shop", url: home.toString() });
  t("duplicate titles across pages (and with the homepage) are flagged on each page", dup.length === 2 && dup.every((x) => x.check.status === "warn") && dup[0].check.detail.includes("/"), dup);

  // Exports
  const input = { site: "www.shop.example", auditedAt: "2026-12-14T10:00:00Z", homeScore: 71, homeChecks: [{ label: "=HYPERLINK(\"x\")", status: "fail", detail: 'Says "hi", then, more' }], pages: [b, { ...b, ok: false, error: "The page answered with error 404.", path: "/gone", checks: [] }] };
  const csv = toCsv(input);
  t("CSV has a header, BOM and one row per check", csv.startsWith("﻿Page,Check,Result,Detail") && csv.split("\r\n").length === 1 + 1 + b.checks.length + 1 + 1, csv.split("\r\n").length);
  t("CSV neutralises spreadsheet formulas", csv.includes(`"'=HYPERLINK(""x"")"`) && !/,=HYPERLINK/.test(csv));
  t("CSV quotes commas and quotes", csv.includes('"Says ""hi"", then, more"'));
  t("CSV includes pages that couldn't load", csv.includes("/gone,Page loads,fail,The page answered with error 404."));
  const md = toMarkdown(input);
  t("Markdown lists fixes before improvements, per page, with the disclaimer", md.includes("# Website audit: www.shop.example") && md.indexOf("**Fix:** Page title") < md.indexOf("Improve: One main heading") && md.includes("don't replace a manual review") && md.includes("## /gone"));

  // Handler: origin, validation and the same-site rule (no network needed: all rejected before any fetch)
  const req = (body: unknown, origin = "https://www.emmaforyou.online") => new Request("https://www.emmaforyou.online/api/audit-pages", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
  const r1 = await handleAuditPages(req({ action: "check", url: "shop-audit-test.com", pages: ["/a"] }, "https://evil.example"));
  t("cross-site requests refused", r1.status === 403);
  const r2 = await handleAuditPages(req({ action: "check", url: "shop-audit-test.com", pages: Array(7).fill("/a") }));
  t("more than 6 pages refused", r2.status === 400);
  const r3 = await handleAuditPages(req({ action: "check", url: "shop-audit-test.com", pages: ["https://evil.example/", "https://169.254.169.254/latest", "//other.example/x"] }));
  t("pages on other hosts refused before any fetch", r3.status === 400 && /aren't on the audited website/.test((await r3.json()).message));
  const r4 = await handleAuditPages(req({ action: "discover", url: "http://127.0.0.1/" }));
  t("private audited site refused", r4.status === 400);
  const r5 = await handleAuditPages(req({ action: "explode", url: "shop-audit-test.com" }));
  t("unknown action refused", r5.status === 400);
  const r6 = await handleAuditPages(req({ action: "check", url: "shop-audit-test.com", pages: ["/"] }));
  t("the homepage alone isn't re-checked", r6.status === 400 && /aren't on the audited website/.test((await r6.json()).message));

  const failed = R.filter(([, ok]) => !ok);
  for (const [n, ok, info] of R) console.log(`${ok ? "PASS" : "FAIL"} ${n}${!ok && info !== undefined ? ` :: ${JSON.stringify(info)}` : ""}`);
  console.log(`\n${R.length - failed.length}/${R.length} passed`);
  process.exit(failed.length ? 1 : 0);
}
main();
