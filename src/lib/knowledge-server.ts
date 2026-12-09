import { createServerFn } from "@tanstack/react-start";
import type { Article } from "./knowledge-data";

/**
 * Knowledge-base data is ~430 KB of article text. Route loaders run in the browser too, so reading
 * KNOWLEDGE directly in a loader or head() ships every article to every visitor on every page.
 * These server functions keep the text on the server: the browser only receives the article being
 * read (or the list without bodies). Data modules are imported inside the handlers, which are
 * stripped from the client bundle.
 *
 * Guides come from two places: the hand-written ones in code (always win on a slug clash) and published rows in
 * `knowledge_articles` written by the content engine (read with the public key: RLS returns published rows only).
 */
export interface KbSource { title: string; url: string; publisher: string; published_at: string | null }
export type KbArticle = Article & { automated?: boolean; sources?: KbSource[]; updatedAt?: string };
export type ArticleSummary = Omit<KbArticle, "body" | "sources">;

const summary = ({ body: _body, sources: _s, ...meta }: KbArticle): ArticleSummary => meta;

interface Row { slug: string; title: string; excerpt: string; category: string; difficulty: string | null; read_time_minutes: number | null; body_md?: string; featured: boolean | null; sources?: KbSource[]; updated_at?: string; created_at: string }

async function dbArticles(select: string, extra = ""): Promise<Row[]> {
  const url = process.env.SUPABASE_URL || (import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const key = process.env.SUPABASE_PUBLISHABLE_KEY || (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined);
  if (!url || !key) return [];
  try {
    const res = await fetch(`${url}/rest/v1/knowledge_articles?published=eq.true&select=${select}${extra}`, { headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(5000) });
    return res.ok ? ((await res.json()) as Row[]) : [];
  } catch { return []; }
}
const toArticle = (r: Row): KbArticle => ({
  slug: r.slug, title: r.title, excerpt: r.excerpt, category: r.category,
  difficulty: (["Beginner", "Intermediate", "Advanced"].includes(String(r.difficulty)) ? r.difficulty : "Beginner") as Article["difficulty"],
  readMin: r.read_time_minutes ?? 5, body: r.body_md ?? "", featured: Boolean(r.featured), automated: true,
  sources: Array.isArray(r.sources) ? r.sources : [], updatedAt: r.updated_at ?? r.created_at,
});

export const getKnowledgeArticle = createServerFn({ method: "GET" })
  .inputValidator((slug: string) => String(slug ?? "").slice(0, 160))
  .handler(async ({ data }) => {
    const { KNOWLEDGE } = await import("./knowledge-data");
    let article: KbArticle | undefined = KNOWLEDGE.find((a) => a.slug === data);
    if (!article && /^[a-z0-9-]{3,120}$/.test(data)) {
      const rows = await dbArticles("slug,title,excerpt,category,difficulty,read_time_minutes,body_md,featured,sources,updated_at,created_at", `&slug=eq.${encodeURIComponent(data)}&limit=1`);
      if (rows[0]) article = toArticle(rows[0]);
    }
    if (!article) return null;
    const { POSTS } = await import("./blog-data");
    const others = [...KNOWLEDGE, ...(await dbArticles("slug,title,excerpt,category,difficulty,read_time_minutes,featured,created_at", "&order=created_at.desc&limit=200")).map(toArticle)];
    const related = others.filter((a) => a.category === article!.category && a.slug !== article!.slug).slice(0, 3).map(summary);
    return { article, related, sharesBlogTitle: POSTS.some((p) => p.title === article!.title) };
  });

export const listKnowledge = createServerFn({ method: "GET" }).handler(async () => {
  const { KNOWLEDGE } = await import("./knowledge-data");
  const known = new Set(KNOWLEDGE.map((a) => a.slug));
  const extra = (await dbArticles("slug,title,excerpt,category,difficulty,read_time_minutes,featured,created_at", "&order=created_at.desc&limit=500")).map(toArticle).filter((a) => !known.has(a.slug));
  return [...KNOWLEDGE.map(summary), ...extra.map(summary)];
});

/** Published database guides for the sitemap. */
export async function kbSitemapRows(): Promise<{ slug: string; lastmod: string }[]> {
  return (await dbArticles("slug,created_at,updated_at", "&limit=2000")).map((r) => ({ slug: r.slug, lastmod: (r.updated_at ?? r.created_at).slice(0, 10) }));
}
