/**
 * Content families: the service lines the daily content engine, the coverage tracker and Emma AI report on.
 * Built from the live catalogue (SERVICES, EXPERTISE, solution categories and tool pages), so the count is never
 * hard-coded: a family is active only while at least one of its pages exists, and any catalogue service that no
 * family claims becomes a family of its own (so a new service is covered the day it is added).
 * `industries` are the blog topic areas (blog-auto/taxonomy.ts) whose news sources feed the family.
 */
import { EXPERTISE, SERVICES } from "./services-data";
import { SOLUTION_CATEGORIES } from "./solutions";

export interface ContentFamilyDef {
  id: string;
  name: string;
  /** Catalogue pages that belong to the family: service/expertise slugs, "cat:<solution category>" or "tool:/path". */
  members: string[];
  /** Blog topic areas whose sources can feed this family. */
  industries: string[];
  /** Words that tie a news item to this family rather than a sibling sharing the same sources. */
  keywords: string[];
}

export const CONTENT_FAMILY_DEFS: ContentFamilyDef[] = [
  { id: "web", name: "Website Design & Development", members: ["website-design", "website-landing-pages", "website-redesign", "wordpress", "funnel-building", "conversion-rate-optimisation", "cat:websites"], industries: ["webdev", "smallbiz"], keywords: ["website", "web design", "landing page", "wordpress", "browser", "web", "page speed", "hosting", "accessibility"] },
  { id: "ecom", name: "Ecommerce & Shopify", members: ["ecommerce", "shopify-ecommerce", "tool:/ecommerce"], industries: ["ecommerce", "payments"], keywords: ["ecommerce", "e-commerce", "shopify", "online store", "checkout", "retail", "marketplace", "cart"] },
  { id: "ai", name: "AI Automation", members: ["ai-automation", "crm-systems", "social-media-automation", "cat:ai-solutions", "cat:automation"], industries: ["ai", "automation"], keywords: ["ai", "automation", "agent", "workflow", "llm", "chatgpt", "crm", "integration"] },
  { id: "receptionist", name: "AI Receptionist", members: ["tool:/ai-receptionist"], industries: ["ai", "automation", "smallbiz"], keywords: ["voice", "receptionist", "call", "phone", "booking", "appointment", "customer service", "chatbot", "support"] },
  { id: "business-apps", name: "Business Applications & Software", members: ["cat:business-apps"], industries: ["automation", "webdev", "logistics"], keywords: ["software", "saas", "dashboard", "portal", "erp", "inventory", "internal tool", "database", "api"] },
  { id: "apps", name: "Mobile & Desktop Applications", members: ["app-development", "cat:mobile-desktop"], industries: ["apps", "webdev"], keywords: ["app", "ios", "android", "mobile", "desktop", "app store", "google play", "pwa"] },
  { id: "seo", name: "SEO & Website Audits", members: ["seo", "analytics", "tool:/website-audit"], industries: ["search"], keywords: ["seo", "search", "google", "ranking", "search console", "ai overviews", "indexing", "analytics"] },
  { id: "email", name: "Email Marketing", members: ["email-marketing"], industries: ["marketing", "smallbiz"], keywords: ["email", "newsletter", "inbox", "deliverability", "subscriber", "mailchimp", "klaviyo"] },
  { id: "social", name: "Social Media Management", members: ["social-media", "marketing-promotion"], industries: ["marketing"], keywords: ["instagram", "tiktok", "facebook", "linkedin", "youtube", "social media", "creator", "threads", "whatsapp"] },
  { id: "ads", name: "Digital Advertising", members: ["ad-marketing", "paid-ads"], industries: ["marketing", "search"], keywords: ["ads", "advertising", "ad", "campaign", "meta ads", "google ads", "ppc", "cpc", "roas"] },
  { id: "leads", name: "Lead Generation & Sales Conversion", members: ["lead-generation", "sales-conversion"], industries: ["marketing", "smallbiz"], keywords: ["leads", "lead generation", "sales", "conversion", "funnel", "pipeline", "customers"] },
  { id: "design", name: "UI/UX Design & Copywriting", members: ["ui-ux-design", "copywriting"], industries: ["ux"], keywords: ["ux", "ui", "usability", "design", "interface", "copy", "accessibility", "design system"] },
  { id: "web3", name: "Web3 & Blockchain", members: ["web3-development", "smart-contract-development", "blockchain-crypto"], industries: ["web3"], keywords: ["web3", "blockchain", "crypto", "smart contract", "ethereum", "defi", "wallet", "stablecoin"] },
  { id: "strategy", name: "Digital Strategy, Consulting & Coaching", members: ["digital-strategy", "business-consulting", "accountability-coaching"], industries: ["smallbiz", "africa-tech"], keywords: ["strategy", "growth", "founder", "startup", "small business", "planning", "productivity"] },
  { id: "publishing", name: "eBook Publishing & Book Marketing", members: ["ebook-publishing", "ebook-formatting-conversion", "book-cover-design", "book-mockups-graphics", "book-metadata-positioning", "book-launch-strategy", "book-marketing"], industries: ["publishing"], keywords: ["book", "ebook", "author", "publishing", "kindle", "kdp", "launch", "readers"] },
  { id: "games", name: "Game Design & Development", members: ["game-design-development", "mobile-game-development"], industries: ["games"], keywords: ["game", "games", "gaming", "unity", "unreal", "multiplayer", "indie", "steam"] },
  { id: "architecture", name: "Architecture & Interior Design", members: ["architecture-interior-3d-design", "interior-design"], industries: ["spaces"], keywords: ["architecture", "architect", "interior", "office", "home", "renovation", "building", "furniture", "space"] },
  { id: "viz", name: "3D Design & Visualization", members: ["3d-rendering-visualization"], industries: ["spaces", "motion"], keywords: ["3d", "render", "rendering", "visualisation", "visualization", "cgi", "model", "walkthrough"] },
  { id: "writing", name: "Professional Writing", members: ["writing-translation", "content-writing"], industries: ["words", "search"], keywords: ["writing", "content", "copy", "blog", "articles", "seo content", "writer"] },
  { id: "editing", name: "Editing & Proofreading", members: ["proofreading-editing"], industries: ["words", "publishing"], keywords: ["editing", "proofreading", "grammar", "style", "editor", "manuscript"] },
  { id: "translation", name: "Translation & Localization", members: ["translation-localization"], industries: ["words"], keywords: ["translation", "localization", "localisation", "language", "languages", "machine translation", "interpreting"] },
  { id: "motion", name: "Video & Animation", members: ["video-animation", "2d-animation", "3d-animation", "motion-graphics", "explainer-videos"], industries: ["motion"], keywords: ["animation", "animated", "motion", "video", "explainer", "2d", "3d", "vfx", "studio"] },
];

export interface ContentFamily extends ContentFamilyDef {
  /** Catalogue pages that exist right now (href). */
  pages: { slug: string; href: string; name: string }[];
  /** Main page to link to. */
  href: string;
}

/** Where a member points, if it exists in the live catalogue. */
function resolve(member: string): { slug: string; href: string; name: string } | null {
  if (member.startsWith("tool:")) { const p = member.slice(5); return { slug: member, href: p, name: p }; }
  if (member.startsWith("cat:")) {
    const c = SOLUTION_CATEGORIES.find((x) => x.slug === member.slice(4));
    return c ? { slug: member, href: `/solutions/${c.slug}`, name: c.name } : null;
  }
  const s = SERVICES.find((x) => x.slug === member);
  if (s) return { slug: s.slug, href: `/services/${s.slug}`, name: s.name };
  const e = EXPERTISE.find((x) => x.slug === member);
  if (e) return { slug: e.slug, href: `/expertise/${e.slug}`, name: e.name };
  return null;
}

let CACHE: ContentFamily[] | null = null;
/** Active content families, derived from the live catalogue on every build. */
export function contentFamilies(): ContentFamily[] {
  if (CACHE) return CACHE;
  const claimed = new Set<string>();
  const out: ContentFamily[] = [];
  for (const d of CONTENT_FAMILY_DEFS) {
    const pages = d.members.map(resolve).filter((x): x is NonNullable<typeof x> => Boolean(x));
    if (!pages.length) continue; // retired service line: no longer active
    d.members.forEach((m) => claimed.add(m));
    out.push({ ...d, pages, href: pages[0].href });
  }
  // Any catalogue service nobody claims becomes its own family, so new services are never left out.
  for (const s of [...SERVICES.map((x) => ({ slug: x.slug, name: x.name, href: `/services/${x.slug}`, short: x.short })), ...EXPERTISE.map((x) => ({ slug: x.slug, name: x.name, href: `/expertise/${x.slug}`, short: x.short }))]) {
    if (claimed.has(s.slug)) continue;
    claimed.add(s.slug);
    out.push({ id: `svc-${s.slug}`, name: s.name, members: [s.slug], industries: [], keywords: s.name.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3), pages: [{ slug: s.slug, href: s.href, name: s.name }], href: s.href });
  }
  CACHE = out;
  return out;
}

export const familyById = (id: string) => contentFamilies().find((f) => f.id === id);

/** The family a blog topic area's article most likely covers (legacy rows without a stored family). */
export function familyForIndustry(industry: string, text = ""): string | null {
  const t = text.toLowerCase();
  const fams = contentFamilies().filter((f) => f.industries.includes(industry));
  if (!fams.length) return null;
  const scored = fams.map((f, i) => ({ id: f.id, s: f.keywords.filter((k) => t.includes(k)).length * 10 - i - f.industries.indexOf(industry) }));
  scored.sort((a, b) => b.s - a.s);
  return scored[0].id;
}
