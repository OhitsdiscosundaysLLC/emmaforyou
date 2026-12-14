import type { EmailItem } from "./email-templates";

/** Plain-text export (paste into any email tool). */
export const toText = (items: EmailItem[]) => items.map((it) => `Day ${it.day}\nSubject: ${it.subject}\nPreview: ${it.preview}\n\n${it.body}`).join("\n\n---\n\n");

// Spreadsheet-safe: a cell starting with = + @ (or a tab/CR) would run as a formula in Excel/Sheets, so it gets a
// leading apostrophe. A leading "-" is left alone ("-20% today" is common copy and is not a formula on its own).
const csvCell = (v: string | number) => { const s = String(v); return `"${(/^[=+@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
/** CSV with one email per row (Mailchimp, Brevo, Klaviyo and spreadsheets all import this). BOM so Excel keeps emoji. */
export const toCsv = (items: EmailItem[]) => "\uFEFF" + ["day,subject,preview,body", ...items.map((it) => [it.day, it.subject, it.preview, it.body].map(csvCell).join(","))].join("\r\n");

/** The visitor's own edits on top of the generated emails (keyed by day). */
export type EmailEdits = Record<number, { subject?: string; preview?: string; body?: string }>;
export const applyEdits = (items: EmailItem[], edits: EmailEdits): EmailItem[] => items.map((it) => ({ ...it, ...(edits[it.day] ?? {}) }));

/** Private browser draft (localStorage): the answers, the generated emails and the visitor's edits. Never uploaded. */
export const EMAIL_DRAFT_KEY = "efy_email_draft_v1";
export interface EmailDraft {
  form: { name: string; businessName: string; businessType: string; goal: string; tone: string; offer: string };
  aiItems: EmailItem[] | null; edits: EmailEdits; step: "form" | "preview"; savedAt: string;
}
export function readEmailDraft(raw: string | null, now = Date.now()): EmailDraft | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as EmailDraft;
    if (!d?.form || typeof d.form.businessName !== "string" || typeof d.form.goal !== "string") return null;
    if (d.aiItems !== null && !(Array.isArray(d.aiItems) && d.aiItems.every((x) => typeof x?.day === "number" && typeof x?.subject === "string" && typeof x?.body === "string"))) return null;
    if (!(now - Date.parse(d.savedAt) <= 30 * 864e5)) return null;
    return { ...d, edits: d.edits && typeof d.edits === "object" ? d.edits : {}, step: d.step === "preview" ? "preview" : "form" };
  } catch { return null; }
}

/**
 * A WhatsApp-sized version of an email: greeting + the first one or two paragraphs + the closing ask, under ~700
 * characters, with *bold* subject. Deterministic (no AI) so it never changes the meaning.
 */
export function toWhatsApp(it: EmailItem, max = 700): string {
  const paras = it.body.replace(/\r/g, "").split(/\n{2,}/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  const sign = /^(best|thanks|cheers|warmly|regards|kind regards|talk soon|see you|love|xx|—|-)/i;
  const body = paras.filter((p) => !sign.test(p) && p.length > 2);
  const greeting = body[0] && body[0].length < 40 && /^(hi|hello|hey|dear|good)/i.test(body[0]) ? body.shift()! : "";
  const ask = [...body].reverse().find((p) => /\?|book|reply|order|tap|click|visit|call|whatsapp|shop|get|claim|use code/i.test(p) && p.length < 260) ?? "";
  const main = body.filter((p) => p !== ask);
  let out = [`*${it.subject}*`, greeting, ...main.slice(0, 2), ask].filter(Boolean).join("\n\n");
  if (out.length > max) {
    out = [`*${it.subject}*`, greeting, main[0] ?? "", ask].filter(Boolean).join("\n\n");
    if (out.length > max) out = `${out.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
  }
  return out;
}

/** mailto: link to send one email to yourself as a test. */
export const mailtoTest = (it: EmailItem) => `mailto:?subject=${encodeURIComponent(it.subject)}&body=${encodeURIComponent(it.body.slice(0, 1800))}`;
