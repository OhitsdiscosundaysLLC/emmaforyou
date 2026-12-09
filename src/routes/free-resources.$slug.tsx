import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { KineticText } from "@/components/future/Kinetic";
import { useEffect, useState } from "react";
import { Check, Copy, Download, RotateCcw } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { getResource } from "@/lib/resources-server";
import MarkdownBody from "@/components/content/MarkdownBody";
import { buildWa } from "@/lib/leads";
import { pageHead, breadcrumbLd, articleLd } from "@/lib/seo";

export const Route = createFileRoute("/free-resources/$slug")({
  loader: async ({ params }) => {
    const found = await getResource({ data: params.slug });
    if (!found) throw notFound();
    return found;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {};
    const m = loaderData.view;
    const path = `/free-resources/${m.slug}`;
    return pageHead({
      title: m.static ? `${m.title} — Free toolkit` : `${m.title} — Free ${m.kind}`,
      description: m.summary.slice(0, 158),
      path,
      ...(m.static ? {} : { type: "article" as const }),
      jsonLd: [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: "Free resources", path: "/free-resources" }, { name: m.title, path }]),
        ...(m.static ? [] : [articleLd({ headline: m.title, description: m.summary, path, section: m.category })]),
      ],
    });
  },
  notFoundComponent: () => (
    <div className="min-h-screen bg-background"><Navbar /><main id="main-content" className="mx-auto max-w-3xl px-5 pb-24 pt-36"><h1 className="font-display text-3xl font-semibold"><KineticText text="That resource doesn't exist" base={60} /></h1><p className="mt-3 text-muted-foreground">It may have moved.</p><Link to="/free-resources" className="mt-6 inline-block font-semibold text-[var(--emma-violet)]">See all free toolkits →</Link></main><Footer /></div>
  ),
  component: ResourcePage,
});

const storeKey = (slug: string) => `efy_resource_${slug}`;

function ResourcePage() {
  const { view: magnet, related } = Route.useLoaderData();
  const slug = magnet.slug;
  const content = { intro: magnet.intro, howToUse: magnet.howToUse, sections: magnet.sections };
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState("");

  // Ticks are saved in this browser only.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storeKey(slug));
      if (raw) setDone(JSON.parse(raw));
    } catch { /* storage unavailable */ }
  }, [slug]);
  const toggle = (id: string) => setDone((d) => {
    const next = { ...d, [id]: !d[id] };
    try { localStorage.setItem(storeKey(slug), JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });
  const reset = () => {
    setDone({});
    try { localStorage.removeItem(storeKey(slug)); } catch { /* ignore */ }
  };
  const copy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? "" : c)), 1500);
    } catch {
      setCopied("");
    }
  };

  const checkItems = content.sections.flatMap((s, si) => (s.checklist ? s.items.map((_, ii) => `${si}-${ii}`) : []));
  const ticked = checkItems.filter((id) => done[id]).length;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="print:hidden"><Navbar /></div>
      <main id="main-content" className="mx-auto max-w-3xl px-5 pb-24 pt-32 print:pt-0">
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground print:hidden">
          <Link to="/free-resources" className="hover:text-foreground">Free resources</Link> <span aria-hidden="true">/</span> <span>{magnet.title}</span>
        </nav>
        <header className="mt-4 rounded-3xl p-6 text-white md:p-8" style={{ background: magnet.gradient }}>
          <div className="text-4xl" aria-hidden="true">{magnet.icon}</div>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight md:text-4xl">{magnet.title}</h1>
          <p className="mt-2 text-sm text-white/85">{magnet.format} · Free</p>
        </header>

        <p className="mt-6 text-base text-muted-foreground">{content.intro}</p>
        {!magnet.static && (magnet.tags.length > 0 || magnet.serviceHref) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
            {magnet.tags.map((t) => <Link key={t} to="/free-resources" search={{ tag: t }} className="rounded-full bg-muted px-2.5 py-1 text-muted-foreground hover:text-foreground">#{t}</Link>)}
            {magnet.serviceHref && <Link to={magnet.serviceHref} className="rounded-full border border-border px-2.5 py-1 font-semibold text-[var(--emma-violet)]">Related service →</Link>}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
          <button type="button" onClick={() => window.print()} className="btn-primary-gradient inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white">
            <Download className="h-4 w-4" aria-hidden="true" /> Save as PDF / print
          </button>
          {/* A file download appears only for a real stored file. */}
          {magnet.file && (
            <a href={magnet.file.url} download className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">
              <Download className="h-4 w-4" aria-hidden="true" /> {magnet.file.label}
            </a>
          )}
          {checkItems.length > 0 && (
            <>
              <span className="text-sm text-muted-foreground" aria-live="polite">{ticked} of {checkItems.length} done</span>
              <button type="button" onClick={reset} className="inline-flex items-center gap-1 rounded-full border border-border px-4 py-2 text-xs font-semibold hover:bg-muted">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Clear ticks
              </button>
            </>
          )}
        </div>
        {checkItems.length > 0 && (
          <p className="mt-2 text-xs text-muted-foreground print:hidden">Your ticks are saved in this browser only.</p>
        )}

        {content.howToUse.length > 0 && <section className="mt-8 rounded-2xl border border-border bg-card p-5">
          <h2 className="font-display text-lg font-bold"><KineticText text="How to use this" base={30} /></h2>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
            {content.howToUse.map((h) => <li key={h}>{h}</li>)}
          </ol>
        </section>}

        {content.sections.map((section, si) => (
          <section key={section.title} className="mt-10 break-inside-avoid-page">
            <h2 className="font-display text-2xl font-bold">{section.title}</h2>
            {section.intro && <p className="mt-2 text-sm text-muted-foreground">{section.intro}</p>}
            <ul className="mt-4 space-y-2">
              {section.items.map((item, ii) => {
                const id = `${si}-${ii}`;
                if (section.checklist) {
                  return (
                    <li key={id}>
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 text-sm hover:bg-muted/50">
                        <input type="checkbox" checked={!!done[id]} onChange={() => toggle(id)} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]" />
                        <span className={done[id] ? "text-muted-foreground line-through" : ""}>{item}</span>
                      </label>
                    </li>
                  );
                }
                return (
                  <li key={id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-3 text-sm">
                    <span className="mt-0.5 w-6 shrink-0 text-right font-semibold text-muted-foreground">{ii + 1}.</span>
                    <span className="flex-1">{item}</span>
                    <button type="button" onClick={() => copy(id, item)} aria-label={`Copy item ${ii + 1}`} className="shrink-0 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground print:hidden">
                      {copied === id ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {!magnet.static && magnet.body && (
          <section className="mt-10">
            {content.sections.length > 0 && <h2 className="mb-4 font-display text-2xl font-bold">The full guide</h2>}
            <MarkdownBody body={magnet.body} />
          </section>
        )}
        {magnet.automated && (
          <section aria-labelledby="res-sources-h" className="mt-10 rounded-2xl border border-border bg-card p-5">
            <h2 id="res-sources-h" className="font-display text-lg font-bold">Sources</h2>
            {magnet.sources.length > 0 && (
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                {magnet.sources.map((src) => <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer" className="font-medium underline decoration-border underline-offset-2">{src.title}</a><span className="text-muted-foreground"> — {src.publisher}</span></li>)}
              </ol>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Drafted with AI from the sources above and published only after passing 20 automated checks (every figure must appear in the sources, links must work, nothing invented). Spotted an error? <Link to="/contact" className="underline">Tell us</Link>.</p>
          </section>
        )}
        {related.length > 0 && (
          <section aria-labelledby="related-res-h" className="mt-12 print:hidden">
            <h2 id="related-res-h" className="font-display text-xl font-bold">Related resources</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-3">
              {related.map((r) => (
                <li key={r.slug}><Link to="/free-resources/$slug" params={{ slug: r.slug }} className="block h-full rounded-2xl border border-border bg-card p-4 hover:border-[var(--emma-violet)]">
                  <span className="text-2xl" aria-hidden="true">{r.icon}</span>
                  <span className="mt-2 block text-sm font-semibold">{r.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{r.format}</span>
                </Link></li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-12 rounded-3xl border border-border bg-card p-6 text-center print:hidden">
          <h2 className="font-display text-xl font-bold"><KineticText text="Want help putting this in place?" base={30} /></h2>
          <p className="mt-2 text-sm text-muted-foreground">We can set up the website, automations or campaigns for you, or review what you've got.</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link to="/book" className="btn-primary-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white">Book a free strategy call</Link>
            <a href={buildWa(`Hi! I'm using "${magnet.title}" and would like help with it.`)} target="_blank" rel="noopener noreferrer" className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">Ask on WhatsApp</a>
            <Link to="/free-resources" className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold hover:bg-muted">More free toolkits</Link>
          </div>
        </section>
      </main>
      <div className="print:hidden"><Footer /></div>
    </div>
  );
}
