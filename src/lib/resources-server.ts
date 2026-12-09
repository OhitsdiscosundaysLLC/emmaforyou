import { createServerFn } from "@tanstack/react-start";

/**
 * Resource library data (/free-resources): the six hand-built toolkits in code plus published rows of the
 * `resources` table (owner-made or written by the content engine), read with the public key so RLS returns only
 * published rows. Server functions keep the text off the client bundle; static slugs always win.
 */
export interface ResourceSection { title: string; intro?: string; items: string[]; checklist?: boolean }
export interface ResourceSource { title: string; url: string; publisher: string; published_at: string | null }
export interface ResourceView {
  slug: string; title: string; summary: string; kind: string; format: string; category: string; tags: string[];
  icon: string; gradient: string; intro: string; howToUse: string[]; sections: ResourceSection[]; body: string;
  sources: ResourceSource[]; automated: boolean; serviceHref: string | null; file: { url: string; label: string } | null;
  static: boolean; date: string | null;
}
export type ResourceCard = Omit<ResourceView, "intro" | "howToUse" | "sections" | "body" | "sources">;

const KIND_LABEL: Record<string, string> = { guide: "Guide", template: "Template", checklist: "Checklist", download: "Download", educational: "Learning", tool: "Tool" };
const KIND_ICON: Record<string, string> = { guide: "📘", template: "🧩", checklist: "✅", download: "⬇️", educational: "🎓", tool: "🛠️" };
const GRAD = ["linear-gradient(135deg,#4f46e5,#a855f7)", "linear-gradient(135deg,#0f766e,#22c55e)", "linear-gradient(135deg,#b45309,#f59e0b)", "linear-gradient(135deg,#1d4ed8,#06b6d4)", "linear-gradient(135deg,#9d174d,#ff6bd6)"];

interface Row {
  slug: string; title: string; summary: string; kind: string; category: string; tags: string[] | null; family: string | null; service_href: string | null;
  body_md?: string; sections?: ResourceSection[]; how_to_use?: string[] | null; file_url: string | null; file_label: string | null; sources?: ResourceSource[];
  origin: string; published_at: string | null;
}
const CARD = "slug,title,summary,kind,category,tags,family,service_href,file_url,file_label,origin,published_at";

async function rows(select: string, extra: string): Promise<Row[]> {
  const url = process.env.SUPABASE_URL || (import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined);
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/resources?status=eq.published&select=${select}${extra}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as Row[]) : [];
  } catch { return []; }
}

const hash = (s: string) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
function fromRow(r: Row): ResourceView {
  return {
    slug: r.slug, title: r.title, summary: r.summary, kind: r.kind, format: `${KIND_LABEL[r.kind] ?? "Resource"} · ${r.category}`, category: r.category,
    tags: r.tags ?? [], icon: KIND_ICON[r.kind] ?? "📘", gradient: GRAD[hash(r.slug) % GRAD.length], intro: r.summary,
    howToUse: r.how_to_use ?? [], sections: Array.isArray(r.sections) ? r.sections : [], body: r.body_md ?? "",
    sources: Array.isArray(r.sources) ? r.sources : [], automated: r.origin === "engine", serviceHref: r.service_href,
    // Only a real stored file gets a download button (file_url is limited to this project's public storage).
    file: r.file_url ? { url: r.file_url, label: r.file_label || "Download the file" } : null, static: false, date: r.published_at,
  };
}

async function staticViews(): Promise<ResourceView[]> {
  const { LEAD_MAGNETS } = await import("./lead-magnets");
  const { RESOURCE_CONTENT } = await import("./resources-content");
  return LEAD_MAGNETS.filter((m) => RESOURCE_CONTENT[m.slug]).map((m) => {
    const c = RESOURCE_CONTENT[m.slug];
    const kind = /checklist/i.test(m.format) ? "checklist" : /template|caption|swipe/i.test(m.format) ? "template" : "guide";
    return {
      slug: m.slug, title: m.title, summary: m.description, kind, format: m.format, category: "Growth toolkits", tags: m.inside.slice(0, 5).map((x) => x.replace(/\s*\(.*\)$/, "")),
      icon: m.icon, gradient: m.gradient, intro: c.intro, howToUse: c.howToUse, sections: c.sections, body: "", sources: [], automated: false, serviceHref: null, file: null, static: true, date: null,
    };
  });
}
const card = ({ intro: _i, howToUse: _h, sections: _s, body: _b, sources: _r, ...c }: ResourceView): ResourceCard => c;

export const listResources = createServerFn({ method: "GET" }).handler(async () => {
  const st = await staticViews();
  const known = new Set(st.map((x) => x.slug));
  const db = (await rows(CARD, "&order=published_at.desc&limit=500")).map(fromRow).filter((x) => !known.has(x.slug));
  return [...st, ...db].map(card);
});

export const getResource = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => String(slug ?? "").slice(0, 120))
  .handler(async ({ data }) => {
    const st = await staticViews();
    let view = st.find((x) => x.slug === data) ?? null;
    if (!view && /^[a-z0-9-]{3,100}$/.test(data)) {
      const r = await rows(`${CARD},body_md,sections,how_to_use,sources`, `&slug=eq.${encodeURIComponent(data)}&limit=1`);
      view = r[0] ? fromRow(r[0]) : null;
    }
    if (!view) return null;
    const all = [...st, ...(await rows(CARD, "&order=published_at.desc&limit=200")).map(fromRow)].filter((x) => x.slug !== view!.slug);
    const score = (x: ResourceView) => (x.category === view!.category ? 3 : 0) + x.tags.filter((t) => view!.tags.includes(t)).length * 2 + (x.kind === view!.kind ? 1 : 0);
    const related = all.map((x) => ({ x, s: score(x) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3).map(({ x }) => card(x));
    return { view, related };
  });

/** Published database resources for the sitemap. */
export async function resourceSitemapRows(): Promise<{ slug: string; lastmod: string | null }[]> {
  return (await rows("slug,published_at", "&limit=2000")).map((r) => ({ slug: r.slug, lastmod: r.published_at?.slice(0, 10) ?? null }));
}
