/** Store audit exports and address handling (src/lib/ecom/audit-export.ts). */
import { byPriority, exportName, normaliseStoreAddress, storeAuditCsv, storeAuditMarkdown } from "@/lib/ecom/audit-export";
import type { StoreAudit } from "@/lib/ecom/audit-server";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const f = (id: string, pass: boolean, severity: "high" | "medium" | "low", extra = {}) => ({ id, category: "seo" as const, title: `Check ${id}`, severity, pass, confidence: "observed" as const, evidence: `Seen ${id}`, affected: ["https://shop.test/a"], impact: "x", fix: `Fix ${id}`, steps: ["one", "two"], effort: "quick" as const, verify: "Re-scan", ...extra });
const audit = {
  url: "https://www.shop-test.com/", finalUrl: "https://www.shop-test.com/", scannedAt: "2026-12-14T10:00:00.000Z",
  platform: { id: "shopify", name: "Shopify", kind: "store", signals: [], connected: null },
  pages: [], pagespeed: { performance: 41, accessibility: 90, seo: 92, lcp: "4.1 s", measuredAt: "2026-12-14T09:58:00.000Z", cached: true },
  scores: { technical: 50, seo: 60, conversion: 70, product: 80 }, overall: 62,
  findings: [f("low", false, "low"), f("ok", true, "high"), f("high", false, "high", { evidence: '=cmd|" /C calc"!A0, "quoted"' }), f("med", false, "medium")],
  product: null, limits: ["Only the home page and 3 products were checked."],
} as unknown as StoreAudit;

const sorted = [...audit.findings].sort(byPriority).map((x) => x.id);
t("fixes sorted high → medium → low, passes last", JSON.stringify(sorted) === JSON.stringify(["high", "med", "low", "ok"]), sorted);
const csv = storeAuditCsv(audit);
const lines = csv.split("\r\n").filter(Boolean);
t("CSV: BOM + header + one row per check", csv.startsWith("﻿Priority,Result") && lines.length === 5, lines.length);
t("CSV: first data row is the high-priority fix", lines[1].startsWith("high,fix,seo,Check high"));
t("CSV: formulas neutralised and quotes escaped", lines[1].includes(`"'=cmd|"" /C calc""!A0, ""quoted"""`), lines[1]);
t("CSV: passed checks carry no fix text", /^,pass,seo,Check ok,Seen ok,observed,,,,,/.test(lines[4]), lines[4]);
const md = storeAuditMarkdown(audit);
t("Markdown: heading, score, platform", md.startsWith("# Store audit: www.shop-test.com") && md.includes("Overall 62/100") && md.includes("Platform: Shopify"));
t("Markdown: lab data labelled, measured time + reuse shown", md.includes("Lighthouse lab test (simulated phone)") && md.includes("measured 2026-12-14 09:58 UTC (reused") && md.includes("not real-visitor data"));
t("Markdown: 3 fixes as checkboxes in priority order with steps", md.includes("## To fix (3)") && md.indexOf("**Check high**") < md.indexOf("**Check med**") && md.indexOf("**Check med**") < md.indexOf("**Check low**") && md.includes("    - two"));
t("Markdown: passes and limits listed", md.includes("## Passed (1)") && md.includes("- Check ok") && md.includes("## Limits of this scan"));
t("Markdown: no lab line when PageSpeed unavailable", !storeAuditMarkdown({ ...audit, pagespeed: "unavailable" } as StoreAudit).includes("Lighthouse"));
t("file names are dated and host-based", exportName(audit, "csv") === "store-audit-shop-test.com-2026-12-14.csv");

const ok = (s: string) => { const r = normaliseStoreAddress(s); return r.ok ? r.url : null; };
t("bare domain accepted", ok("mystore.com") === "https://mystore.com/");
t("product link kept", ok("https://www.mystore.com/products/red-shoe?variant=1") === "https://www.mystore.com/products/red-shoe?variant=1");
t("www + path without scheme accepted", ok("  www.mystore.com/collections/all ") === "https://www.mystore.com/collections/all");
t("empty, spaces, no dot, other schemes and credentials refused", [" ", "my store.com", "localhost", "ftp://mystore.com", "https://u:p@mystore.com", "javascript:alert(1)"].every((s) => !normaliseStoreAddress(s).ok));
t("refusals explain what to type", !normaliseStoreAddress("").ok && /mystore\.com/.test((normaliseStoreAddress("") as { message: string }).message));

const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`);
process.exit(failed.length ? 1 : 0);
