/** Proposal builder helpers: missing-field messages, accept checks, text export, private draft (lib/proposal-tools.ts). */
import { acceptMissing, missingFields, proposalMarkdown, readDraft } from "@/lib/proposal-tools";
import { TIERS } from "@/lib/pricing-data";
import type { ProposalDoc, ProposalRequest } from "@/lib/proposal";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const req: ProposalRequest = { business: "Glow Studio", contactName: "Ada", industry: "Salon & beauty", location: "Lagos", hasWebsite: "no", goals: ["Get more enquiries"], services: [], budget: "$100–300 / month", timeline: "Within a month", notes: "" };
const doc: ProposalDoc = { title: "Growth plan for Glow Studio", summary: "Sum.", goals: ["More bookings"], challenges: ["Missed DMs"], recommendedPlan: "Growth", planReason: "Fits.", phases: [{ name: "Setup", when: "Week 1", deliverables: ["Website", "WhatsApp button"] }], extras: [{ item: "Logo", note: "Quoted on call" }], measures: [{ metric: "Enquiries", how: "Count per week" }], nextSteps: ["Book a call"] };

t("complete form has nothing missing", missingFields(req).length === 0);
const m = missingFields({ business: " a ", contactName: "", goals: [] });
t("every missing field named, in form order", m.map((x) => x.key).join() === "business,contactName,goals" && m.every((x) => x.message.length > 10), m);
t("accept: needs name, a contact and the tick", acceptMissing({ name: "", whatsapp: "", email: "x@", agree: false }).length === 3);
t("accept: WhatsApp alone is enough", acceptMissing({ name: "Ada Okafor", whatsapp: "+234 800 000", email: "", agree: true }).length === 0);
t("accept: email must look like an email", acceptMissing({ name: "Ada Okafor", whatsapp: "", email: "ada@", agree: true }).length === 1 && acceptMissing({ name: "Ada Okafor", whatsapp: "", email: "ada@glow.ng", agree: true }).length === 0);

const growth = TIERS.find((x) => x.name === "Growth")!;
const md = proposalMarkdown(doc, req, growth, { date: "14 December 2026", validUntil: "13 January 2027", site: "www.emmaforyou.online" });
t("text export: title, recipient, sections", md.startsWith("# Growth plan for Glow Studio") && md.includes("Prepared for Ada, Glow Studio") && ["## Summary", "## The plan", "## Investment", "## Next steps"].every((h) => md.includes(h)));
t("text export: price comes from the published tier", md.includes(`**Growth**: $${growth.monthly} / month`), md.match(/Recommended plan.*$/m)?.[0]);
t("text export: tier features listed", growth.features.every((f) => md.includes(`- ${f}`)));
t("text export: validity and source date", md.includes("Valid until 13 January 2027") && md.includes("www.emmaforyou.online/pricing on 14 December 2026"));
const ent = TIERS.find((x) => "custom" in x && x.custom)!;
t("custom tier says Custom quote, no $0", proposalMarkdown({ ...doc, recommendedPlan: "Enterprise" }, req, { ...ent, custom: true }, { date: "d", validUntil: "v", site: "s" }).includes("**Enterprise**: Custom quote."));

const now = Date.parse("2026-12-14T10:00:00Z");
const good = JSON.stringify({ form: req, doc, aiWritten: true, savedAt: "2026-12-10T10:00:00Z" });
t("draft restored when recent", readDraft(good, now)?.doc?.title === doc.title);
t("draft older than 30 days ignored", readDraft(JSON.stringify({ form: req, doc, aiWritten: true, savedAt: "2026-10-01T00:00:00Z" }), now) === null);
t("corrupt or foreign drafts ignored", [null, "", "{", "[]", JSON.stringify({ form: { business: 1 } }), JSON.stringify({ form: { business: "x", goals: "no" }, savedAt: "2026-12-13" })].every((x) => readDraft(x as string | null, now) === null));

const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`);
process.exit(failed.length ? 1 : 0);
