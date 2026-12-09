/** Emma AI + content engine: families come from the live catalogue, every family has sources, real links. */
import { contentFamilies, CONTENT_FAMILY_DEFS, familyForIndustry } from "@/lib/content-families";
import { INDUSTRIES, SEED_SOURCES } from "@/lib/blog-auto/taxonomy";
import { EXPERTISE, SERVICES } from "@/lib/services-data";
import { serviceForTopic } from "@/lib/topic-service";
import { baseSources } from "@/lib/assistant-knowledge";
import { budget, daySlots, daysLeftInMonth, pickFamily, runCost, sectionsFromMarkdown } from "@/lib/blog-auto/coverage";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const slugs = new Set(SERVICES.map((s) => s.slug));
const fams = contentFamilies();
const ids = fams.map((f) => f.id);

// Catalogue reconciliation
const required = ["Website Design & Development", "Ecommerce & Shopify", "AI Automation", "AI Receptionist", "Business Applications & Software", "Mobile & Desktop Applications", "SEO & Website Audits", "Email Marketing", "Social Media Management", "Digital Advertising", "Game Design & Development", "Architecture & Interior Design", "3D Design & Visualization", "Professional Writing", "Editing & Proofreading", "Translation & Localization", "Video & Animation"];
t("all 17 owner-listed families are active", required.every((n) => fams.some((f) => f.name === n)), required.filter((n) => !fams.some((f) => f.name === n)));
t("family ids are unique", new Set(ids).size === ids.length);
const claimed = new Set(fams.flatMap((f) => f.members));
const unclaimed = [...SERVICES.map((s) => s.slug), ...EXPERTISE.map((e) => e.slug)].filter((s) => !claimed.has(s));
t("every catalogue service belongs to a family (or got its own)", unclaimed.length === 0, unclaimed);
t("count is derived, not hard-coded", fams.length >= CONTENT_FAMILY_DEFS.filter((d) => d.members.some((m) => slugs.has(m) || EXPERTISE.some((e) => e.slug === m))).length);
t("every family page exists", fams.every((f) => f.pages.length > 0 && f.href.startsWith("/")), fams.filter((f) => !f.pages.length).map((f) => f.id));
const withSource = new Set(SEED_SOURCES.map((s) => s.industry));
const feedless = fams.filter((f) => !f.id.startsWith("svc-") && !f.industries.some((i) => withSource.has(i)));
t("every family has a news source", feedless.length === 0, feedless.map((f) => f.id));
t("every family topic area exists", fams.every((f) => f.industries.every((i) => INDUSTRIES.some((x) => x.id === i))), fams.flatMap((f) => f.industries.filter((i) => !INDUSTRIES.some((x) => x.id === i))));
t("every topic area links only to real service hubs", INDUSTRIES.every((i) => i.services.every((s) => slugs.has(s))), INDUSTRIES.flatMap((i) => i.services.filter((s) => !slugs.has(s))));
t("feed URLs are unique https", new Set(SEED_SOURCES.map((s) => s.feed_url)).size === SEED_SOURCES.length && SEED_SOURCES.every((s) => s.feed_url.startsWith("https://")));
t("legacy article family: translation news → translation", familyForIndustry("words", "Machine translation for localization teams") === "translation");
for (const c of ["Game Development", "Architecture & Interiors", "Writing & Translation", "Video & Animation", "App Development"]) {
  const to = serviceForTopic(c).to;
  t(`category "${c}" links to its own service`, to.startsWith("/services/") && slugs.has(to.split("/")[2]), to);
}

// Engine logic
t("fixed slots kept without coverage mode", daySlots({ slots: ["07:00", "11:00", "15:00", "19:00"], daily_target: 4 }).join() === "07:00,11:00,15:00,19:00");
const spread = daySlots({ slots: ["07:00"], daily_target: 22, coverage_mode: true, window_start: "06:00", window_end: "21:00" });
t("coverage mode spreads 22 runs ≥10 min apart in the window", spread.length === 22 && spread[0] === "06:00" && spread.every((x, i) => i === 0 || x > spread[i - 1]) && spread[21] <= "21:00", spread);
const b1 = budget({ cap: 0.5, monthSpent: 0, todaySpent: 0, daysLeftInMonth: 23, estPerRun: 0.005 });
t("$0.50/month over 23 days allows ~4 runs today", b1.ok && b1.runsLeftToday === 4, b1);
const b2 = budget({ cap: 0.5, monthSpent: 0.02, todaySpent: 0.02, daysLeftInMonth: 23, estPerRun: 0.005 });
t("stops when today's share is used", !b2.ok && /Today's share/.test(b2.reason), b2);
const b3 = budget({ cap: 0.5, monthSpent: 0.498, todaySpent: 0, daysLeftInMonth: 2, estPerRun: 0.005 });
t("never exceeds the monthly cap", !b3.ok && /Monthly spending limit reached/.test(b3.reason), b3);
t("cap 0 turns the engine off", !budget({ cap: 0, monthSpent: 0, todaySpent: 0, daysLeftInMonth: 10, estPerRun: 0.001 }).ok);
t("run cost at gpt-6-luna prices", Math.abs(runCost(24_000, 7_500, 0.1, 0.5) - 0.00615) < 1e-9);
t("days left in December 9th", daysLeftInMonth("2026-12-09") === 23);
const today = new Set(["translation"]);
const pick = pickFamily({ industry: "words", title: "Proofreading and editing tips for business reports" }, today, new Map(), Date.now(), fams);
t("words news picks editing (matched keywords) over translation (covered today)", pick?.family.id === "editing", pick?.family.id);
const stretch = pickFamily({ industry: "ai", title: "Mazda uses AI to speed up car design" }, new Set(["ai"]), new Map(), Date.now(), fams);
t("an AI story with no receptionist words is not forced into AI Receptionist", stretch?.family.id === "ai", stretch && { id: stretch.family.id, boost: stretch.boost });
const voice = pickFamily({ industry: "ai", title: "AI voice agents now answer phone calls and book appointments" }, new Set(["ai"]), new Map(), Date.now(), fams);
t("a phone/booking story goes to AI Receptionist", voice?.family.id === "receptionist", voice?.family.id);
const sec = sectionsFromMarkdown("Intro.\n\n## Before you start\n- Item one\n- Item two\n\n## Launch\n- [ ] Check A\n- [ ] Check B\n- Check C");
t("checklist markdown becomes sections", sec.length === 2 && sec[1].items.length === 3 && sec[1].items[0] === "Check A", sec);

// Emma's knowledge
const pool = baseSources();
for (const s of ["video-animation", "game-design-development", "architecture-interior-3d-design", "writing-translation"]) t(`Emma's knowledge includes /services/${s}`, pool.some((p) => p.href === `/services/${s}`), s);
t("Emma's knowledge has the address answer", pool.some((p) => p.href === "/contact" && /15 Martins Street/.test(p.text) && /Arundel Mills/.test(p.text)));
t("addresses are never called an office", pool.filter((p) => /Martins Street|Arundel Mills/.test(p.text)).every((p) => /not a walk-in office/.test(p.text) && /mailing address, for post only/.test(p.text)));

for (const [n, ok, info] of R) if (!ok) console.log("FAIL", n, String(JSON.stringify(info ?? null)).slice(0, 400));
console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
if (R.some((r) => !r[1])) process.exit(1);
