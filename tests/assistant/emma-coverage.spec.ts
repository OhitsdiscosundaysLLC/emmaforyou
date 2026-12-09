/** Emma AI + content engine: every catalogue family has a blog topic area, sources and real service links. */
import { FAMILIES } from "@/lib/service-catalog";
import { INDUSTRIES, INDUSTRY_FAMILY, SEED_SOURCES } from "@/lib/blog-auto/taxonomy";
import { SERVICES } from "@/lib/services-data";
import { serviceForTopic } from "@/lib/topic-service";
import { baseSources } from "@/lib/assistant-knowledge";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const slugs = new Set(SERVICES.map((s) => s.slug));
const famIds = new Set(FAMILIES.map((f) => f.id));

const mapped = new Set(Object.values(INDUSTRY_FAMILY));
t("every service family has at least one blog topic area", FAMILIES.every((f) => mapped.has(f.id)), FAMILIES.filter((f) => !mapped.has(f.id)).map((f) => f.id));
t("every topic area maps to a real family", INDUSTRIES.every((i) => famIds.has(INDUSTRY_FAMILY[i.id])), INDUSTRIES.filter((i) => !famIds.has(INDUSTRY_FAMILY[i.id])).map((i) => i.id));
t("every topic area links only to real service hubs", INDUSTRIES.every((i) => i.services.every((s) => slugs.has(s))), INDUSTRIES.flatMap((i) => i.services.filter((s) => !slugs.has(s))));
const withSource = new Set(SEED_SOURCES.map((s) => s.industry));
t("every topic area has a news source", INDUSTRIES.every((i) => withSource.has(i.id)), INDUSTRIES.filter((i) => !withSource.has(i.id)).map((i) => i.id));
t("feed URLs are unique https", new Set(SEED_SOURCES.map((s) => s.feed_url)).size === SEED_SOURCES.length && SEED_SOURCES.every((s) => s.feed_url.startsWith("https://")));
for (const c of ["Game Development", "Architecture & Interiors", "Writing & Translation", "Video & Animation", "App Development"]) {
  const to = serviceForTopic(c).to;
  t(`category "${c}" links to its own service`, to.startsWith("/services/") && slugs.has(to.split("/")[2]), to);
}
const pool = baseSources();
for (const s of ["video-animation", "game-design-development", "architecture-interior-3d-design", "writing-translation"]) {
  t(`Emma's knowledge includes /services/${s}`, pool.some((p) => p.href === `/services/${s}`), s);
}
t("Emma's knowledge has the address answer", pool.some((p) => p.href === "/contact" && /15 Martins Street/.test(p.text) && /Arundel Mills/.test(p.text)));
t("addresses are never called an office", pool.filter((p) => /Martins Street|Arundel Mills/.test(p.text)).every((p) => !/\b(head )?office (is|at)\b/i.test(p.text) && /not a walk-in office/.test(p.text)));

for (const [n, ok, info] of R) if (!ok) console.log("FAIL", n, String(JSON.stringify(info ?? null)).slice(0, 400));
console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
if (R.some((r) => !r[1])) process.exit(1);
