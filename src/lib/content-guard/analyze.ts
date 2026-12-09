/**
 * SEO cleanup monitor: pure analysis of a crawl (tested in tests/assistant/content-guard.spec.ts).
 * Finds sitemap inconsistencies, broken internal links, outdated (redirecting) internal links, orphaned pages and
 * duplicate titles / descriptions / bodies. Every finding names the pages involved; nothing is changed automatically.
 */
export interface CrawledPage {
  path: string; inSitemap: boolean; status: number | null; location: string | null; canonical: string | null;
  noindex: boolean | null; title: string | null; description: string | null; bodyHash: string | null; links: string[];
}
export interface Issue { kind: string; severity: "high" | "medium" | "low"; path: string; detail: string; pages?: string[] }

const SKIP_LINK = /^\/(api|_build|assets|_serverFn|dashboard|portal|login|account|p\/|community)|\.(png|jpe?g|webp|svg|gif|ico|xml|txt|pdf|css|js|json|mp4|woff2?)$/i;

/** Internal links on a page: same-site paths only, normalised (no query, hash or trailing slash). */
export function extractLinks(html: string, origin: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"/gi)) {
    let h = m[1].replace(/&amp;/g, "&");
    if (h.startsWith(origin)) h = h.slice(origin.length) || "/";
    if (!h.startsWith("/") || h.startsWith("//")) continue;
    h = h.split("#")[0].split("?")[0];
    if (h.length > 1 && h.endsWith("/")) h = h.slice(0, -1);
    if (!h || SKIP_LINK.test(h)) continue;
    out.add(h);
  }
  return [...out];
}

export function pageFacts(html: string) {
  const pick = (re: RegExp) => html.match(re)?.[1]?.trim() ?? null;
  const canonical = pick(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i) ?? pick(/<link[^>]+href="([^"]+)"[^>]+rel="canonical"/i);
  const robots = pick(/<meta[^>]+name="robots"[^>]+content="([^"]+)"/i);
  const title = pick(/<title>([^<]*)<\/title>/i);
  const description = pick(/<meta[^>]+name="description"[^>]+content="([^"]*)"/i);
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim().toLowerCase().slice(0, 6000);
  return { canonical, noindex: robots ? /noindex/i.test(robots) : false, title, description, text: main };
}

export function analyze(pages: CrawledPage[], site: string): { issues: Issue[]; summary: Record<string, number> } {
  const issues: Issue[] = [];
  const byPath = new Map(pages.map((p) => [p.path, p]));
  const sitemap = pages.filter((p) => p.inSitemap);
  // 1. Sitemap inconsistencies
  for (const p of sitemap) {
    if (p.status === null) issues.push({ kind: "sitemap_unreachable", severity: "high", path: p.path, detail: "Listed in the sitemap but did not answer." });
    else if (p.status >= 300 && p.status < 400) issues.push({ kind: "sitemap_redirect", severity: "medium", path: p.path, detail: `Listed in the sitemap but redirects (${p.status}) to ${p.location ?? "?"}.` });
    else if (p.status !== 200) issues.push({ kind: "sitemap_error", severity: "high", path: p.path, detail: `Listed in the sitemap but returns ${p.status}.` });
    else {
      if (p.noindex) issues.push({ kind: "sitemap_noindex", severity: "medium", path: p.path, detail: "Listed in the sitemap but marked noindex." });
      const want = `${site}${p.path === "/" ? "/" : p.path}`;
      if (p.canonical && p.canonical !== want && p.canonical !== `${site}${p.path}`) issues.push({ kind: "canonical_mismatch", severity: "medium", path: p.path, detail: `Canonical points to ${p.canonical}.` });
      if (!p.canonical) issues.push({ kind: "canonical_missing", severity: "low", path: p.path, detail: "No canonical link." });
    }
  }
  // 2. Broken and outdated internal links
  const inbound = new Map<string, Set<string>>();
  for (const p of pages) if (p.status === 200) for (const l of p.links) { if (!inbound.has(l)) inbound.set(l, new Set()); inbound.get(l)!.add(p.path); }
  for (const [target, from] of inbound) {
    const t = byPath.get(target);
    if (!t || t.status === null) continue;
    const pagesList = [...from].slice(0, 5);
    if (t.status === 404 || t.status === 410 || t.status >= 500) issues.push({ kind: "broken_link", severity: "high", path: target, detail: `Returns ${t.status} but is linked from ${from.size} page(s).`, pages: pagesList });
    else if (t.status >= 300 && t.status < 400) issues.push({ kind: "outdated_link", severity: "low", path: target, detail: `Redirects (${t.status}) to ${t.location ?? "?"}; link to the final URL instead (${from.size} page(s)).`, pages: pagesList });
  }
  // 3. Orphaned pages: in the sitemap, live, and no other page links to them.
  for (const p of sitemap) {
    if (p.path === "/" || p.status !== 200) continue;
    const from = [...(inbound.get(p.path) ?? [])].filter((x) => x !== p.path);
    if (!from.length) issues.push({ kind: "orphaned", severity: "medium", path: p.path, detail: "No internal link points to this page (only the sitemap lists it)." });
  }
  // 4. Duplicates among live, indexable pages
  const live = pages.filter((p) => p.status === 200 && !p.noindex && p.inSitemap);
  const dup = (key: (p: CrawledPage) => string | null, kind: string, label: string, severity: Issue["severity"]) => {
    const m = new Map<string, string[]>();
    for (const p of live) { const k = key(p); if (!k) continue; if (!m.has(k)) m.set(k, []); m.get(k)!.push(p.path); }
    for (const [k, ps] of m) if (ps.length > 1) issues.push({ kind, severity, path: ps[0], detail: `${ps.length} pages share the same ${label}: "${k.slice(0, 90)}"`, pages: ps.slice(0, 8) });
  };
  dup((p) => p.title?.toLowerCase().trim() || null, "duplicate_title", "title", "medium");
  dup((p) => p.description?.toLowerCase().trim() || null, "duplicate_description", "description", "low");
  dup((p) => p.bodyHash, "duplicate_content", "page text", "high");
  const summary: Record<string, number> = { pages: pages.length, sitemap: sitemap.length };
  for (const i of issues) summary[i.kind] = (summary[i.kind] ?? 0) + 1;
  return { issues, summary };
}
