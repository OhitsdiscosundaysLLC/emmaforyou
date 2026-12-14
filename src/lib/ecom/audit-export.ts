/**
 * Store audit exports (pure; tests in tests/tools/store-audit-export.spec.ts). Everything is built in the visitor's
 * browser from the audit they just ran: nothing is uploaded or stored. Fixes are ordered high → low priority.
 */
import type { AuditFinding, StoreAudit } from "./audit-server";
import { csvCell } from "../audit-pages";

const RANK = { high: 0, medium: 1, low: 2 } as const;
export const byPriority = (a: AuditFinding, b: AuditFinding) => Number(a.pass) - Number(b.pass) || RANK[a.severity] - RANK[b.severity];

/** Address typed by the visitor: accepts "mystore.com", "www.mystore.com/products/x" or a full https:// link. */
export function normaliseStoreAddress(input: string): { ok: true; url: string } | { ok: false; message: string } {
  const s = input.trim();
  if (!s) return { ok: false, message: "Enter your store's address, for example mystore.com." };
  if (s.length > 300) return { ok: false, message: "That address is too long." };
  if (/\s/.test(s)) return { ok: false, message: "Web addresses can't contain spaces." };
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes(".") || u.username || u.password) throw new Error();
    return { ok: true, url: u.toString() };
  } catch { return { ok: false, message: "That doesn't look like a web address. Try mystore.com or paste a product link." }; }
}

export function storeAuditCsv(a: StoreAudit): string {
  const rows: unknown[][] = [["Priority", "Result", "Area", "Check", "What we saw", "Evidence", "Fix", "Steps", "Effort", "How to check it worked", "Affected addresses"]];
  for (const f of [...a.findings].sort(byPriority)) rows.push([f.pass ? "" : f.severity, f.pass ? "pass" : "fix", f.category, f.title, f.evidence, f.confidence, f.pass ? "" : f.fix, f.pass ? "" : f.steps.join(" / "), f.pass ? "" : f.effort, f.pass ? "" : f.verify, f.affected.join(" ")]);
  return "﻿" + rows.map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

export function storeAuditMarkdown(a: StoreAudit): string {
  const host = new URL(a.finalUrl).hostname;
  const todo = [...a.findings].filter((f) => !f.pass).sort(byPriority);
  const L = [`# Store audit: ${host}`, "", `Scanned ${new Date(a.scannedAt).toUTCString()} with the free EmmaForYou store audit. Overall ${a.overall}/100. Platform: ${a.platform.name}.`, "", "Only what any visitor can see was checked: no private sales data. Automated checks don't replace a manual review.", ""];
  if (a.pagespeed !== "unavailable" && a.pagespeed) {
    const p = a.pagespeed;
    L.push(`Google Lighthouse lab test (simulated phone): performance ${p.performance ?? "—"}, accessibility ${p.accessibility ?? "—"}, SEO ${p.seo ?? "—"}${p.measuredAt ? `, measured ${p.measuredAt.slice(0, 16).replace("T", " ")} UTC${p.cached ? " (reused from an earlier test)" : ""}` : ""}. Lab scores are not real-visitor data.`, "");
  }
  L.push(`## To fix (${todo.length})`, "");
  if (!todo.length) L.push("- Nothing failed in this scan.");
  for (const f of todo) {
    L.push(`- [ ] **${f.title}** (${f.severity} priority, ${f.effort})`, `  - Seen: ${f.evidence}`, `  - Fix: ${f.fix}`);
    for (const s of f.steps) L.push(`    - ${s}`);
    L.push(`  - Check it worked: ${f.verify}`);
  }
  const passed = a.findings.filter((f) => f.pass);
  L.push("", `## Passed (${passed.length})`, "", ...passed.map((f) => `- ${f.title}`));
  if (a.limits.length) L.push("", "## Limits of this scan", "", ...a.limits.map((l) => `- ${l}`));
  return L.join("\n") + "\n";
}

export const exportName = (a: StoreAudit, ext: string) => `store-audit-${new URL(a.finalUrl).hostname.replace(/^www\./, "")}-${a.scannedAt.slice(0, 10)}.${ext}`;
