/** Email generator: formula-safe CSV, visitor edits, private draft (lib/email-tools.ts). */
import { applyEdits, readEmailDraft, toCsv, toText } from "@/lib/email-tools";
const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const items = [
  { day: 1, subject: "=HYPERLINK(\"http://x\")", preview: "+1 tip", body: "-20% today only\n\nHi there" },
  { day: 3, subject: "@channel news", preview: "p", body: "b" },
];
const csv = toCsv(items);
t("CSV: BOM for Excel", csv.startsWith("﻿day,subject,preview,body"));
t("CSV: = + @ neutralised", csv.includes(`"'=HYPERLINK(""http://x"")"`) && csv.includes(`"'+1 tip"`) && csv.includes(`"'@channel news"`), csv);
t("CSV: a leading minus in copy is kept as written", csv.includes(`"-20% today only`));
const edited = applyEdits(items, { 3: { subject: "Fresh news", body: "New body" } });
t("edits replace only that email's fields", edited[1].subject === "Fresh news" && edited[1].body === "New body" && edited[1].preview === "p" && edited[0].subject === items[0].subject);
t("exports use the edited text", toText(edited).includes("Subject: Fresh news") && !toText(edited).includes("@channel news"));
const now = Date.parse("2026-12-14T10:00:00Z");
const form = { name: "Ada", businessName: "Ada's Kitchen", businessType: "Restaurant", goal: "Welcome", tone: "Warm", offer: "" };
t("draft restored", readEmailDraft(JSON.stringify({ form, aiItems: items, edits: { 1: { subject: "x" } }, step: "preview", savedAt: "2026-12-13T10:00:00Z" }), now)?.edits[1]?.subject === "x");
t("old draft ignored", readEmailDraft(JSON.stringify({ form, aiItems: null, edits: {}, step: "form", savedAt: "2026-10-01T00:00:00Z" }), now) === null);
t("malformed drafts ignored", [null, "x", "{}", JSON.stringify({ form, aiItems: [{ day: "1" }], savedAt: "2026-12-13" })].every((r) => readEmailDraft(r as string | null, now) === null));
t("draft keeps no contact details", !("email" in form) && !("whatsapp" in form));
const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`); process.exit(failed.length ? 1 : 0);
