/**
 * Content guard (POST /api/content-guard, called by pg_cron every 10 minutes; safe to call by anyone: it only does
 * work that is due, in bounded batches).
 * 1. Removal verification: every unpublish / archive / delete in content_audit_log is checked until it is gone from
 *    the public site (404/410), the sitemap and Emma's active knowledge; pages that still link to it are reported.
 * 2. SEO cleanup monitor: once a day (or when staff ask), crawl every sitemap URL plus the internal links found, in
 *    ~40-second batches, then record sitemap inconsistencies, broken/outdated internal links, orphans and duplicates.
 * It reports; it never edits or deletes content.
 */
import { adminDb } from "@/lib/ai/guard";
import { SITE_URL } from "@/lib/seo";
import { analyze, extractLinks, pageFacts, type CrawledPage } from "./analyze";

type Db = Awaited<ReturnType<typeof adminDb>>;
const UA = "EmmaForYou-ContentGuard/1.0 (+https://www.emmaforyou.online)";
const BUDGET_MS = 40_000;

async function get(path: string): Promise<{ status: number | null; location: string | null; html: string }> {
  try {
    const res = await fetch(`${SITE_URL}${path}`, { redirect: "manual", headers: { "User-Agent": UA, Accept: "text/html" }, signal: AbortSignal.timeout(12_000) });
    const html = res.status === 200 && (res.headers.get("content-type") ?? "").includes("html") ? await res.text() : "";
    return { status: res.status, location: res.headers.get("location"), html };
  } catch { return { status: null, location: null, html: "" }; }
}

async function sitemapPaths(): Promise<string[]> {
  try {
    const res = await fetch(`${SITE_URL}/sitemap.xml?guard=${Date.now()}`, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(15_000) });
    const xml = await res.text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE_URL, "") || "/");
  } catch { return []; }
}

async function sha(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

/* ---------------------------------------------------------------- 1. removal verification */
export async function verifyRemovals(db: Db): Promise<{ checked: number; verified: number; attention: number }> {
  const { data } = await db.from("content_audit_log").select("id,path,content_type,content_id,verify_attempts").eq("verify_status", "pending").order("at").limit(15);
  const rows = (data ?? []) as { id: number; path: string; content_type: string; content_id: string; verify_attempts: number }[];
  if (!rows.length) return { checked: 0, verified: 0, attention: 0 };
  const sitemap = new Set(await sitemapPaths());
  let verified = 0, attention = 0;
  for (const r of rows) {
    const isFact = r.content_type === "fact"; // a fact links to a page that stays live (e.g. /contact): only Emma's knowledge matters
    // Re-published since? Then this removal is superseded, not a failure.
    const table = { blog: "blog_articles", kb: "knowledge_articles", resource: "resources", fact: "knowledge_facts" }[r.content_type]!;
    const { data: cur } = await db.from(table).select("*").eq("id", r.content_id).maybeSingle();
    const livePub = cur ? (r.content_type === "kb" ? cur.published === true : cur.status === "published") : false;
    const { data: k } = await db.from("knowledge_documents").select("id").eq("status", "current").eq("source_type", r.content_type).eq("source_id", r.content_id).limit(1);
    const inKnowledge = Boolean(k?.length);
    let page: { status: number | null } = { status: null }, inSitemap = false, linkedFrom: string[] = [];
    if (!isFact) {
      page = await get(r.path);
      inSitemap = sitemap.has(r.path);
      // Published pages that still link to the removed path (reported, never edited automatically).
      const like = `%(${r.path})%`;
      const [b, kb, res] = await Promise.all([
        db.from("blog_articles").select("slug").eq("status", "published").like("body", like).limit(20),
        db.from("knowledge_articles").select("slug").eq("published", true).like("body_md", like).limit(20),
        db.from("resources").select("slug").eq("status", "published").like("body_md", like).limit(20),
      ]);
      linkedFrom = [
        ...((b.data ?? []) as { slug: string }[]).map((x) => `/blog/${x.slug}`),
        ...((kb.data ?? []) as { slug: string }[]).map((x) => `/knowledge-base/${x.slug}`),
        ...((res.data ?? []) as { slug: string }[]).map((x) => `/free-resources/${x.slug}`),
      ].filter((p) => p !== r.path);
    }
    const gone = isFact || page.status === 404 || page.status === 410;
    const verification = { checked_at: new Date().toISOString(), republished: livePub, http_status: isFact ? null : page.status, in_sitemap: inSitemap, in_emma_knowledge: inKnowledge, linked_from: linkedFrom };
    const clean = gone && !inSitemap && !inKnowledge;
    const attempts = r.verify_attempts + 1;
    // Sitemap/knowledge can lag a few minutes; after 6 checks (~1 hour) anything left needs a person.
    let status: "verified" | "attention" | "pending" = clean ? (linkedFrom.length ? "attention" : "verified") : attempts >= 6 ? "attention" : "pending";
    if (livePub) status = "verified"; // superseded by a later publish (its own audit row records that)
    if (status === "verified") verified++;
    if (status === "attention") attention++;
    await db.from("content_audit_log").update({ verify_status: status, verification, verify_attempts: attempts, ...(status !== "pending" ? { verified_at: new Date().toISOString() } : {}) }).eq("id", r.id);
  }
  return { checked: rows.length, verified, attention };
}

/* ---------------------------------------------------------------- 2. SEO cleanup monitor */
export async function seoMonitor(db: Db, opts: { force?: boolean } = {}): Promise<Record<string, unknown>> {
  const started = Date.now();
  const { data: state } = await db.from("content_guard_state").select("*").eq("id", 1).maybeSingle();
  const { data: running } = await db.from("seo_monitor_runs").select("id,phase,started_at").eq("status", "running").order("id", { ascending: false }).limit(1).maybeSingle();
  let run = running as { id: number; phase: string; started_at: string } | null;
  if (run && Date.now() - Date.parse(run.started_at) > 6 * 3600_000) {
    await db.from("seo_monitor_runs").update({ status: "failed", error: "Did not finish within 6 hours.", finished_at: new Date().toISOString() }).eq("id", run.id);
    run = null;
  }
  if (!run) {
    const last = state?.last_seo_run ? Date.parse(state.last_seo_run) : 0;
    const requested = state?.seo_run_requested_at ? Date.parse(state.seo_run_requested_at) : 0;
    const due = opts.force || Date.now() - last > 24 * 3600_000 || requested > last;
    if (!due) return { seo: "not due" };
    const paths = await sitemapPaths();
    if (!paths.length) return { seo: "sitemap unavailable" };
    const ins = await db.from("seo_monitor_runs").insert({ status: "running", phase: "crawl" }).select("id,phase,started_at").single();
    run = ins.data as { id: number; phase: string; started_at: string };
    await db.from("seo_monitor_pages").insert([...new Set(paths)].map((path) => ({ run_id: run!.id, path, in_sitemap: true })));
    await db.from("content_guard_state").update({ last_seo_run: new Date().toISOString() }).eq("id", 1);
  }
  // Crawl unchecked pages until the time budget is used.
  let crawled = 0;
  while (Date.now() - started < BUDGET_MS) {
    const { data: batch } = await db.from("seo_monitor_pages").select("path,in_sitemap").eq("run_id", run.id).eq("checked", false).limit(8);
    const todo = (batch ?? []) as { path: string; in_sitemap: boolean }[];
    if (!todo.length) break;
    const results = await Promise.all(todo.map(async (t) => {
      const r = await get(t.path);
      const f = r.html ? pageFacts(r.html) : null;
      return {
        run_id: run!.id, path: t.path, in_sitemap: t.in_sitemap, checked: true, status: r.status, location: r.location,
        canonical: f?.canonical ?? null, noindex: f?.noindex ?? null, title: f?.title ?? null, description: f?.description ?? null,
        body_hash: f && f.text.length > 200 ? await sha(f.text) : null,
        // Only sitemap pages' links are followed (one level), so the crawl stays bounded.
        links: t.in_sitemap && r.html ? extractLinks(r.html, SITE_URL) : [],
      };
    }));
    await db.from("seo_monitor_pages").upsert(results, { onConflict: "run_id,path" });
    crawled += results.length;
  }
  const { count: left } = await db.from("seo_monitor_pages").select("path", { count: "exact", head: true }).eq("run_id", run.id).eq("checked", false);
  if ((left ?? 0) > 0) { await db.from("seo_monitor_runs").update({ pages_checked: crawled }).eq("id", run.id); return { seo: "crawling", crawled, left }; }
  if (run.phase === "crawl") {
    // Add every linked path that is not in the sitemap, so broken/redirecting links get checked too.
    const { data: all } = await db.from("seo_monitor_pages").select("path,links").eq("run_id", run.id).limit(5000);
    const known = new Set(((all ?? []) as { path: string }[]).map((p) => p.path));
    const extra = [...new Set(((all ?? []) as { links: string[] }[]).flatMap((p) => p.links ?? []))].filter((l) => !known.has(l)).slice(0, 400);
    if (extra.length) await db.from("seo_monitor_pages").insert(extra.map((path) => ({ run_id: run!.id, path, in_sitemap: false })));
    await db.from("seo_monitor_runs").update({ phase: "links" }).eq("id", run.id);
    return { seo: "checking linked pages", extra: extra.length };
  }
  // Done: analyse and record.
  const { data: rows } = await db.from("seo_monitor_pages").select("*").eq("run_id", run.id).limit(6000);
  const pages: CrawledPage[] = ((rows ?? []) as Record<string, unknown>[]).map((r) => ({
    path: String(r.path), inSitemap: Boolean(r.in_sitemap), status: (r.status as number | null) ?? null, location: (r.location as string | null) ?? null,
    canonical: (r.canonical as string | null) ?? null, noindex: (r.noindex as boolean | null) ?? null, title: (r.title as string | null) ?? null,
    description: (r.description as string | null) ?? null, bodyHash: (r.body_hash as string | null) ?? null, links: (r.links as string[]) ?? [],
  }));
  const { issues, summary } = analyze(pages, SITE_URL);
  await db.from("seo_monitor_runs").update({ status: "done", phase: "done", finished_at: new Date().toISOString(), pages_checked: pages.length, summary, issues }).eq("id", run.id);
  // Keep the last 14 runs' page data.
  const { data: old } = await db.from("seo_monitor_runs").select("id").order("id", { ascending: false }).range(14, 200);
  for (const o of (old ?? []) as { id: number }[]) await db.from("seo_monitor_pages").delete().eq("run_id", o.id);
  return { seo: "done", issues: issues.length, summary };
}

export async function handleContentGuard(request: Request): Promise<Response> {
  const json = (b: unknown, s = 200) => Response.json(b, { status: s, headers: { "Cache-Control": "no-store" } });
  if (request.method !== "POST") return json({ ok: false }, 405);
  try {
    const db = await adminDb();
    const removals = await verifyRemovals(db);
    await db.from("content_guard_state").update({ last_removal_check: new Date().toISOString() }).eq("id", 1);
    const seo = await seoMonitor(db);
    return json({ ok: true, removals, ...seo });
  } catch (e) {
    console.error("[content-guard]", e instanceof Error ? e.message : e);
    return json({ ok: false, error: "guard failed" }, 500);
  }
}
