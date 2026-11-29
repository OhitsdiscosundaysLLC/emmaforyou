import { Link } from "@tanstack/react-router";
import { POSTS } from "@/lib/blog-data";
import { COMPARISONS } from "@/lib/comparisons";
import { serviceForTopic } from "@/lib/topic-service";

/**
 * "Guides for this service": links a service page down to the articles and comparisons about it
 * (articles already link up to the service via serviceForTopic), so each service is a real pillar
 * page for its topic cluster. Renders nothing when there are no related guides.
 */
export default function GuideLinks({ path, name }: { path: string; name: string }) {
  const posts = POSTS.filter((p) => serviceForTopic(p.category).to === path).slice(0, 6);
  const compares = COMPARISONS.filter((c) => c.howWeHelp?.links?.some((l: { to: string }) => l.to === path)).slice(0, 3);
  if (posts.length === 0 && compares.length === 0) return null;
  return (
    <section aria-labelledby="guides-h" className="mx-auto max-w-6xl px-5 py-14">
      <h2 id="guides-h" className="font-display text-2xl font-bold md:text-3xl">Guides for {name.toLowerCase()}</h2>
      <p className="mt-2 text-muted-foreground">Practical answers before you decide, written by the team that does the work.</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <li key={p.slug}>
            <Link to="/blog/$slug" params={{ slug: p.slug }} className="block h-full rounded-2xl border border-border bg-card p-4 transition hover:border-[color:var(--emma-violet)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Guide</span>
              <span className="mt-1 block font-semibold text-foreground">{p.seoTitle || p.title}</span>
            </Link>
          </li>
        ))}
        {compares.map((c) => (
          <li key={c.slug}>
            <Link to="/compare/$slug" params={{ slug: c.slug }} className="block h-full rounded-2xl border border-border bg-card p-4 transition hover:border-[color:var(--emma-violet)]">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Comparison</span>
              <span className="mt-1 block font-semibold text-foreground">{c.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
