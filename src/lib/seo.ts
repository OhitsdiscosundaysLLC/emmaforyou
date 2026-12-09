/**
 * Central SEO helpers. Every public route builds its <head> with `pageHead()` so titles,
 * descriptions, canonicals, social tags and JSON-LD stay consistent and unique.
 *
 * SITE_URL: the one canonical address (www.emmaforyou.online since Nov 2026; the apex redirects to it with a 308).
 * Every copy of the site (Vercel, emmaforyou.vercel.app, Lovable) points its canonicals, sitemap, robots.txt,
 * llms.txt and structured data here, so search engines index one site, not three. VITE_SITE_URL overrides it.
 */

export const SITE_URL = String(
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_SITE_URL) || "https://www.emmaforyou.online",
).replace(/\/+$/, "");

export const SITE_NAME = "EmmaForYou";
export const WHATSAPP_URL = "https://wa.me/message/HHGMMWMRJFYUC1";
/** Public business contact details, identical on the site, in structured data and on the Google Business Profile. */
export const BUSINESS_PHONE = "+2349153005047";
export const BUSINESS_PHONE_DISPLAY = "+234 915 300 5047";
export const BUSINESS_EMAIL = "help@emmaforyou.online";
export const DEFAULT_OG_IMAGE = "/og/emmaforyou-og.png";

export const FOUNDER = {
  name: "Emmanuel Oluwaseun Akinloye",
  jobTitle: "Founder & CEO",
  image: "/images/emmanuel.jpg",
  /** What Emmanuel does, in his own words (owner-confirmed). */
  roles: ["Developer", "Marketer & promoter", "UI/UX designer", "Conversion rate optimisation expert", "Business consultant", "Accountability coach", "Web3 developer", "Solidity and smart contract developer", "Crypto and blockchain developer"],
};

/** One-sentence entity description, used verbatim wherever the business is described. */
export const ORG_DESCRIPTION =
  "EmmaForYou is an AI automation and digital growth agency founded by Emmanuel Oluwaseun Akinloye. It builds AI chat and booking automation, websites and apps, ecommerce stores, UI/UX design, conversion optimisation, email, social media, paid advertising and promotion, Web3 and smart contract development, plus business consulting and accountability coaching, for small and growing businesses in Nigeria, the USA, Europe and Africa.";

export const SERVICES_OFFERED = [
  "AI automation and chatbots",
  "Website design and development",
  "Ecommerce and Shopify development",
  "Email marketing and automation",
  "Social media management",
  "Paid advertising (Meta and Google)",
  "Search engine optimisation",
  "Lead generation and sales funnels",
  "CRM setup",
  "App development",
  "UI/UX design",
  "Conversion rate optimisation",
  "Marketing and promotion",
  "Business consulting",
  "Accountability coaching",
  "Web3 and dApp development",
  "Smart contract (Solidity) development",
  "Blockchain and crypto projects",
  "eBook creation, formatting and conversion",
  "Book cover design, mockups and promotional graphics",
  "Book marketing and launch strategy",
  "Game design and development (2D, 3D, mobile, PC and web)",
  "Multiplayer game development",
  "Architectural concept design and visualisation",
  "Interior design and space planning",
  "3D modelling and rendering",
  "Website and SEO content writing",
  "Business and technical writing",
  "Proofreading and editing",
  "Translation and localisation (English, French, Spanish, German)",
  "2D and 3D animation",
  "Motion graphics and logo animation",
  "Animated explainer videos",
];

/**
 * Where clients come from: the work is delivered remotely worldwide. Countries listed are those with client work in
 * portfolio-data (Nigeria, United States, Germany, France, South Africa); no office or address is implied.
 */
export const AREAS_SERVED = ["Nigeria", "United States", "Germany", "France", "South Africa"];
const AREA_LD = [{ "@type": "City", name: "Lagos", containedInPlace: { "@type": "Country", name: "Nigeria" } }, { "@type": "Place", name: "Worldwide (remote delivery)" }, ...AREAS_SERVED.map((name) => ({ "@type": "Country", name }))];

export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

type JsonLd = Record<string, unknown>;

/** Trim text for a meta description: whole sentences if possible, otherwise whole words. */
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const sentences = t.match(/[^.!?]+[.!?]+/g) || [];
  let out = "";
  for (const s of sentences) {
    if ((out + s).trim().length > max) break;
    out += s;
  }
  if (out.trim().length >= 70) return out.trim();
  const cut = t.slice(0, max - 1);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[,;:\s—–-]+$/, "") + "…";
}

export interface PageHeadInput {
  title: string;
  description: string;
  /** Social share text, when it should differ from the search description. */
  ogDescription?: string;
  path: string;
  image?: string;
  imageAlt?: string;
  type?: "website" | "article" | "profile";
  noindex?: boolean;
  jsonLd?: JsonLd | JsonLd[];
  publishedTime?: string;
  /** Language versions of this page, e.g. [{ hreflang: "fr", path: "/fr" }]. Include the page itself. */
  alternates?: { hreflang: string; path: string }[];
  /** Open Graph locale, e.g. "fr_FR". Defaults to en_US. */
  locale?: string;
}

/** Add the brand to a title only when it still fits in a search result (~60 characters). */
export function withBrand(title: string, suffix = " | EmmaForYou"): string {
  return title.length + suffix.length <= 62 ? `${title}${suffix}` : title;
}

/**
 * A meta description from an excerpt, topped up with the opening paragraph of a markdown body
 * when the excerpt alone is too thin to describe the page.
 */
export function describe(excerpt: string, markdownBody = ""): string {
  const clean = (t: string) => t.replace(/[#*_`>\[\]]/g, "").replace(/\(https?:[^)]*\)/g, "").replace(/\\n/g, " ").replace(/\s+/g, " ").trim();
  let text = clean(excerpt);
  if (text.length < 110 && markdownBody) {
    const paras = markdownBody.replace(/\\n/g, "\n").split(/\n\s*\n/).map((p) => p.trim()).filter((p) => p && !p.startsWith("#") && !/^[-*\d]/.test(p));
    if (paras[0]) text = `${text.replace(/[.!?]?$/, ".")} ${clean(paras[0])}`;
  }
  return clip(text, 158);
}

/** Owner SEO overrides from the control room (published only), keyed by path. Filled by live-config. */
let SEO_OVERRIDES: Record<string, { title?: string; description?: string; noindex?: boolean }> = {};
export function setSeoOverrides(map: typeof SEO_OVERRIDES) { SEO_OVERRIDES = map; }
export function seoOverrideFor(path: string) { return SEO_OVERRIDES[path.replace(/\/$/, "") || "/"]; }

/** Build a TanStack Router head object for a page. Published owner overrides win and are server-rendered. */
export function pageHead(input: PageHeadInput) {
  const o = seoOverrideFor(input.path);
  const p: PageHeadInput = o ? { ...input, title: o.title || input.title, description: o.description || input.description, noindex: input.noindex || !!o.noindex } : input;
  const url = absoluteUrl(p.path);
  const image = absoluteUrl(p.image || DEFAULT_OG_IMAGE);
  // Google truncates titles past ~60 characters; when the brand suffix is what pushes a title over, drop it from
  // <title> only (the page name is what searchers scan). Social titles keep the full text.
  const docTitle = p.title.length > 62 && /\s[|—–-]\s*EmmaForYou$/.test(p.title) ? p.title.replace(/\s[|—–-]\s*EmmaForYou$/, "") : p.title;
  const meta: Record<string, string>[] = [
    { title: docTitle },
    { name: "description", content: p.description },
    { name: "robots", content: p.noindex ? "noindex, follow" : "index, follow, max-image-preview:large" },
    { property: "og:type", content: p.type || "website" },
    { property: "og:site_name", content: SITE_NAME },
    { property: "og:locale", content: p.locale || "en_US" },
    { property: "og:title", content: p.title },
    { property: "og:description", content: p.ogDescription || p.description },
    { property: "og:url", content: url },
    { property: "og:image", content: image },
    { property: "og:image:alt", content: p.imageAlt || p.title },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: p.title },
    { name: "twitter:description", content: p.ogDescription || p.description },
    { name: "twitter:image", content: image },
  ];
  if (p.publishedTime) meta.push({ property: "article:published_time", content: p.publishedTime });
  const ld = p.jsonLd ? (Array.isArray(p.jsonLd) ? p.jsonLd : [p.jsonLd]) : [];
  return {
    meta,
    links: p.noindex
      ? []
      : [{ rel: "canonical", href: url }, ...(p.alternates ?? []).map((x) => ({ rel: "alternate", hrefLang: x.hreflang, href: absoluteUrl(x.path) }))],
    scripts: ld.map((x) => ({ type: "application/ld+json", children: JSON.stringify(x) })),
  };
}

/* ------------------------------------------------------------------ */
/* Structured data builders                                            */
/* ------------------------------------------------------------------ */

export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const FOUNDER_ID = `${SITE_URL}/#founder`;

export function organizationLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    // Organization, not LocalBusiness/ProfessionalService: EmmaForYou has no public premises or address.
    "@type": "Organization",
    "@id": ORG_ID,
    name: SITE_NAME,
    // How people type the brand: Google currently auto-corrects "emmaforyou" to another name, so spell the variants out.
    alternateName: ["Emma For You", "EmmaForYou.online"],
    url: SITE_URL,
    // Brand logo chosen by the owner: the founder portrait (plain square crop of /images/emmanuel.webp).
    logo: { "@type": "ImageObject", url: absoluteUrl("/icons/emmanuel-logo-512.png"), width: 512, height: 512, caption: "EmmaForYou" },
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    description: ORG_DESCRIPTION,
    founder: { "@id": FOUNDER_ID },
    // Owner-confirmed facts (2026-12): founded 2020, team of 10–49.
    foundingDate: "2020",
    numberOfEmployees: { "@type": "QuantitativeValue", minValue: 10, maxValue: 49 },
    // Profiles that belong to EmmaForYou and link back here: tells search engines and AI assistants which "EmmaForYou" this is.
    sameAs: SAME_AS,
    areaServed: AREA_LD,
    knowsAbout: SERVICES_OFFERED,
    slogan: "AI automation, websites and growth systems for ambitious businesses",
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "EmmaForYou services",
      itemListElement: SERVICES_OFFERED.map((name) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name } })),
    },
    telephone: BUSINESS_PHONE,
    email: BUSINESS_EMAIL,
    // Owner-provided offices (2026-12-09): Lagos head office first, then the US address.
    address: OFFICES.map(officeAddressLd),
    location: OFFICES.map((o) => ({ "@type": "Place", name: `EmmaForYou — ${o.label}`, address: officeAddressLd(o) })),
    contactPoint: [{ "@type": "ContactPoint", contactType: "sales", telephone: BUSINESS_PHONE, email: BUSINESS_EMAIL, url: WHATSAPP_URL, areaServed: "Worldwide", availableLanguage: ["English", "French", "Spanish", "German"] }],
  };
}

/**
 * Office addresses given by the owner on 2026-12-09 (Lagos = head office; US = mailing/office address).
 * Lagos Island postcode: sources differ (101001 per Wikipedia/NIPOST area code; 101223 on some lists) — owner to confirm.
 */
export const OFFICES = [
  { id: "lagos", label: "Head office, Lagos", street: "15 Martins Street", locality: "Lagos Island", city: "Lagos", region: "Lagos State", postalCode: "101001", country: "NG", countryName: "Nigeria" },
  { id: "us", label: "United States", street: "7661 Arundel Mills Blvd #1033", locality: "Hanover", city: "Hanover", region: "MD", postalCode: "21076", country: "US", countryName: "United States" },
] as const;

export const officeLine = (o: (typeof OFFICES)[number]) =>
  o.country === "NG" ? `${o.street}, ${o.locality}, ${o.city}, ${o.countryName}` : `${o.street}, ${o.city}, ${o.region} ${o.postalCode}, USA`;

const officeAddressLd = (o: (typeof OFFICES)[number]) => ({
  "@type": "PostalAddress", streetAddress: o.street, addressLocality: o.country === "NG" ? `${o.locality}, ${o.city}` : o.city,
  addressRegion: o.region, postalCode: o.postalCode, addressCountry: o.country,
});

/**
 * EmmaForYou's own public profiles (Organization `sameAs`). Add a URL only after checking it is live, belongs to
 * EmmaForYou and names emmaforyou.online — never a profile of someone else with a similar name.
 */
export const SAME_AS: string[] = [
  "https://agencylist.com/agencies/emmaforyou/", // verified live 2026-12-08, followed link to the site
];

export function websiteLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: SITE_NAME,
    alternateName: ["Emma For You", "EmmaForYou.online"],
    description: ORG_DESCRIPTION,
    publisher: { "@id": ORG_ID },
    inLanguage: "en",
  };
}

export function founderLd(): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": FOUNDER_ID,
    name: FOUNDER.name,
    jobTitle: FOUNDER.jobTitle,
    description: `Founder of EmmaForYou. ${FOUNDER.roles.join(", ")}.`,
    knowsAbout: ["Web and app development", "Digital marketing", "UI/UX design", "Conversion rate optimisation", "Business consulting", "Accountability coaching", "AI automation", "Web3 development", "Solidity", "Smart contracts", "Blockchain", "Cryptocurrency"],
    image: absoluteUrl(FOUNDER.image),
    worksFor: { "@id": ORG_ID },
    url: absoluteUrl("/about"),
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function serviceLd(s: { name: string; description: string; path: string; serviceType?: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${absoluteUrl(s.path)}#service`,
    name: s.name,
    serviceType: s.serviceType || s.name,
    description: s.description,
    url: absoluteUrl(s.path),
    provider: { "@id": ORG_ID },
    areaServed: AREA_LD,
  };
}

/** Convert dates like "Apr 18, 2026" to ISO (YYYY-MM-DD). Returns undefined if unparseable. */
export function isoDate(input: string): string | undefined {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return undefined;
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())).toISOString().slice(0, 10);
}

export function articleLd(a: { headline: string; description: string; path: string; datePublished?: string; dateModified?: string; authorName?: string; authorRole?: string; section?: string; type?: "Article" | "BlogPosting" }): JsonLd {
  const isFounder = a.authorName === FOUNDER.name;
  return {
    "@context": "https://schema.org",
    "@type": a.type || "Article",
    headline: a.headline.slice(0, 110),
    description: a.description,
    mainEntityOfPage: absoluteUrl(a.path),
    url: absoluteUrl(a.path),
    image: absoluteUrl(DEFAULT_OG_IMAGE),
    ...(a.datePublished ? { datePublished: a.datePublished } : {}),
    ...(a.dateModified || a.datePublished ? { dateModified: a.dateModified || a.datePublished } : {}),
    ...(a.section ? { articleSection: a.section } : {}),
    author: isFounder
      ? { "@id": FOUNDER_ID }
      : a.authorName
        ? { "@type": "Person", name: a.authorName, ...(a.authorRole ? { jobTitle: a.authorRole } : {}), worksFor: { "@id": ORG_ID } }
        : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    inLanguage: "en",
  };
}

/** A client project. `image` only when it's the client's real screenshot, never a stock stand-in. */
export function creativeWorkLd(w: { name: string; description: string; path: string; image?: string; about?: string }): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: `${w.name} — client project`,
    description: w.description,
    url: absoluteUrl(w.path),
    ...(w.image ? { image: absoluteUrl(w.image) } : {}),
    creator: { "@id": ORG_ID },
    ...(w.about ? { about: w.about } : {}),
  };
}

export function itemListLd(name: string, items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, url: absoluteUrl(it.path) })),
  };
}

/**
 * Search Console / Bing Webmaster verification. Paste the token from each tool into the
 * environment variables VITE_GOOGLE_SITE_VERIFICATION and VITE_BING_SITE_VERIFICATION.
 */
/** Google Search Console token for the emmaforyou.lovable.app property (public by design; it only proves ownership). For www.emmaforyou.online use a DNS (domain) property or set VITE_GOOGLE_SITE_VERIFICATION. */
const GOOGLE_SITE_VERIFICATION = String(import.meta.env.VITE_GOOGLE_SITE_VERIFICATION || "j6roLB7t3mG0xjG29kUy-hB6o5zNN4ZtBlyJ1YKgNhw");

export const VERIFICATION_META = [
  GOOGLE_SITE_VERIFICATION ? { name: "google-site-verification", content: GOOGLE_SITE_VERIFICATION } : null,
  import.meta.env.VITE_BING_SITE_VERIFICATION ? { name: "msvalidate.01", content: String(import.meta.env.VITE_BING_SITE_VERIFICATION) } : null,
].filter((x): x is { name: string; content: string } => Boolean(x));

/** hreflang set shared by the homepage and its French and German versions. */
export const HOME_ALTERNATES = [
  { hreflang: "en", path: "/" },
  { hreflang: "fr", path: "/fr" },
  { hreflang: "de", path: "/de" },
  { hreflang: "x-default", path: "/" },
];

/**
 * Search titles for the main commercial pages, written around measured buyer searches (Serpstat, Nov 2026; see
 * docs/seo/keyword-map.csv). Each one only names what the page offers. Pages not listed keep their built titles;
 * the owner can still override any title from the control room (seo:/path).
 */
export const SEO_TITLES: Record<string, string> = {
  "/services/website-design": "Small Business Website Design & Development",
  "/expertise/website-redesign": "Website Redesign Services (Keep Your Google Rankings)",
  "/services/ai-automation": "AI Automation Agency: AI Agents, Chatbots & Workflows",
  "/services/email-marketing": "Email Marketing Services & Automation for Small Businesses",
  "/services/social-media": "Social Media Management & Marketing Services",
  "/services/ad-marketing": "Facebook, Instagram & Google Ads Management",
  "/services/ecommerce": "Shopify Expert & Ecommerce Website Development",
  "/services/app-development": "Mobile App & Web Application Development Company",
  "/services/ebook-publishing": "eBook Design, Formatting & Publishing Services",
  "/services/game-design-development": "Game Development Company: 2D, 3D, Mobile & Multiplayer",
  "/expertise/mobile-game-development": "Mobile Game Development for Android & iOS",
  "/services/architecture-interior-3d-design": "Architectural Design, Interior Design & 3D Visualisation",
  "/expertise/interior-design": "Interior Design Services for Homes & Businesses (Lagos)",
  "/expertise/3d-rendering-visualization": "3D Rendering Services: Architectural, Interior & Product",
  "/services/writing-translation": "Professional Writing, Editing & Translation Services",
  "/expertise/content-writing": "Website Content Writing & SEO Content Services",
  "/expertise/proofreading-editing": "Proofreading & Editing Services for Business Documents",
  "/expertise/translation-localization": "Translation Services: Documents, Websites & Marketing",
  "/services/video-animation": "Animation Studio: 2D, 3D, Motion Graphics & Explainer Videos",
  "/expertise/2d-animation": "2D Animation Services: Character, Cartoon & Whiteboard",
  "/expertise/3d-animation": "3D Animation Services: Product, Character & Architectural",
  "/expertise/motion-graphics": "Motion Graphics Design & Logo Animation Services",
  "/expertise/explainer-videos": "Animated Explainer Video Production",
  "/expertise/seo": "SEO Services for Small Businesses: Technical, Local & On-Page",
  "/expertise/wordpress": "WordPress Developer: Website Design, WooCommerce & Speed",
  "/expertise/shopify-ecommerce": "Shopify Expert: Store Setup, Themes & Conversion",
  "/expertise/business-consulting": "Business Consultant for Small Business Growth",
  "/expertise/ui-ux-design": "UI/UX Design Services for Websites, Apps & Dashboards",
  "/expertise/web3-development": "Web3 & dApp Development Company",
  "/expertise/smart-contract-development": "Smart Contract Development (Solidity)",
  "/expertise/crm-systems": "CRM Setup & Automation for Small Businesses",
  "/expertise/lead-generation": "Lead Generation Services for Small Businesses",
  "/expertise/funnel-building": "Sales Funnel Building Services",
};

/** "<keyword title> | EmmaForYou", kept within ~70 characters. */
export function seoTitleFor(path: string, fallback: string): string {
  const t = SEO_TITLES[path];
  if (!t) return fallback;
  return `${t} | EmmaForYou`.length <= 72 ? `${t} | EmmaForYou` : t;
}

/** FAQPage markup for questions that are visibly answered on the page. */
export function faqLd(items: { q: string; a: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

/**
 * Questions from an article's "## Frequently asked questions" section: each "### Question" heading
 * followed by its answer paragraph(s), up to the next "## " heading. Markdown links/bold are stripped.
 */
export function articleFaqs(body: string): { q: string; a: string }[] {
  const m = body.split(/\n## /).find((sec) => /^Frequently asked questions/i.test(sec));
  if (!m) return [];
  const out: { q: string; a: string }[] = [];
  for (const part of m.split(/\n### /).slice(1)) {
    const [q, ...rest] = part.split("\n");
    const a = rest.join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
    if (q.trim() && a) out.push({ q: q.trim(), a });
  }
  return out;
}
