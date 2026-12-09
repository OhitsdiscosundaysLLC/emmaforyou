import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { listResources, type ResourceCard } from "@/lib/resources-server";
import { motion } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { LEAD_MAGNETS, type LeadMagnet } from "@/lib/lead-magnets";
import { submitMagnet, buildWa } from "@/lib/leads";
import { pageHead, breadcrumbLd } from "@/lib/seo";

export const Route = createFileRoute("/free-resources/")({
  component: FreeResources,
  validateSearch: (s: Record<string, unknown>): { q?: string; tag?: string; kind?: string; cat?: string } => ({
    ...(typeof s.q === "string" && s.q ? { q: s.q.slice(0, 80) } : {}), ...(typeof s.tag === "string" && s.tag ? { tag: s.tag.slice(0, 40) } : {}),
    ...(typeof s.kind === "string" && s.kind ? { kind: s.kind.slice(0, 20) } : {}), ...(typeof s.cat === "string" && s.cat ? { cat: s.cat.slice(0, 60) } : {}),
  }),
  loader: () => listResources(),
  head: () =>
    pageHead({
      title: "Free Resource Library — Guides, Templates, Checklists & Toolkits",
      description: "Free guides, templates, checklists and growth toolkits for every EmmaForYou service: websites, ecommerce, AI, apps, SEO, marketing, games, interiors, writing, translation and animation.",
      path: "/free-resources",
      jsonLd: [breadcrumbLd([{ name: "Home", path: "/" }, { name: "Free resources", path: "/free-resources" }])],
    }),
});

function FreeResources() {
  const [open, setOpen] = useState<LeadMagnet | null>(null);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24">
        <section className="mx-auto max-w-6xl px-5">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <span className="inline-block rounded-full glass px-4 py-1.5 text-xs font-medium text-muted-foreground">100% Free Toolkits</span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight md:text-6xl">
              Get our best <span className="gradient-text">growth playbooks</span> — free
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
              Practical checklists, templates and plans you can use this week. Each one opens as a page you can tick off, copy from and save as a PDF.
            </p>
          </motion.div>

          <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {LEAD_MAGNETS.map((m, i) => (
              <motion.button
                key={m.slug}
                onClick={() => setOpen(m)}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="group flex flex-col rounded-3xl border border-border bg-card p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl text-3xl text-white" style={{ background: m.gradient }}>{m.icon}</div>
                <h2 className="mt-5 font-display text-xl font-bold">{m.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{m.description}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                  <span>{m.format}</span>
                  <span>Free</span>
                </div>
                <span className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-foreground group-hover:gap-2 transition-all">
                  Get it free →
                </span>
              </motion.button>
            ))}
          </div>
        </section>
        <Library />
      </main>
      <Footer />
      {open && <DownloadModal magnet={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

function DownloadModal({ magnet, onClose }: { magnet: LeadMagnet; onClose: () => void }) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [opted, setOpted] = useState(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await submitMagnet({
      name: name.trim(), whatsapp: whatsapp.trim(), email: email.trim() || undefined, business_type: businessType.trim() || undefined,
      resource_slug: magnet.slug, resource_title: magnet.title,
      opted_in_weekly: opted,
    });
    setBusy(false);
    if (!res.ok) {
      setError("We couldn't save your details just now. You can still open the toolkit below, or try again.");
      return;
    }
    setDone(true);
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 p-4 backdrop-blur" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={magnet.title} onClick={(e) => e.stopPropagation()} className="w-full max-w-lg overflow-hidden rounded-3xl border border-border bg-card shadow-2xl">
        <div className="flex items-center gap-4 p-6 text-white" style={{ background: magnet.gradient }}>
          <div className="text-4xl">{magnet.icon}</div>
          <div className="flex-1">
            <h2 className="font-display text-lg font-bold">{magnet.title}</h2>
            <p className="text-xs text-white/80">{magnet.format} · Free</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-white/20 px-3 py-1 text-sm"><span aria-hidden="true">✕</span></button>
        </div>

        {!done ? (
          <form onSubmit={submit} className="space-y-3 p-6">
            <p className="text-sm text-muted-foreground">What's inside:</p>
            <ul className="ml-4 list-disc space-y-1 text-sm text-foreground">
              {magnet.inside.slice(0, 3).map((p) => <li key={p}>{p}</li>)}
            </ul>
            <div className="pt-2">
              <input className="input" aria-label="Your name" autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <input className="input" aria-label="WhatsApp number" type="tel" autoComplete="tel" placeholder="WhatsApp number" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} required />
            <input className="input" aria-label="Email (optional)" type="email" autoComplete="email" placeholder="Email (optional)" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="input" aria-label="Business type" placeholder="Business type (e.g. Fashion, Clinic)" value={businessType} onChange={(e) => setBusinessType(e.target.value)} />
            <label className="flex items-start gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={opted} onChange={(e) => setOpted(e.target.checked)} className="mt-0.5" />
              <span>Send me 1 weekly growth tip — unsubscribe anytime</span>
            </label>
            <button disabled={busy} className="btn-primary-gradient inline-flex w-full items-center justify-center gap-2 rounded-full px-6 py-3.5 font-semibold text-white disabled:opacity-60">
              {busy ? "Saving..." : "Open my free toolkit →"}
            </button>
            {error && (
              <div role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                {error}{" "}
                <Link to="/free-resources/$slug" params={{ slug: magnet.slug }} className="font-semibold underline">Open the toolkit</Link>
              </div>
            )}
          </form>
        ) : (
          <div className="space-y-3 p-6 text-center">
            <p className="font-display text-2xl font-bold">✅ All set!</p>
            <p className="text-sm text-muted-foreground">Your toolkit is ready. Open it to tick items off, copy templates and save it as a PDF.</p>
            <Link to="/free-resources/$slug" params={{ slug: magnet.slug }} className="btn-primary-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white">Open the toolkit →</Link>
            <p className="text-xs text-muted-foreground">Questions about it? <a href="https://wa.me/message/HHGMMWMRJFYUC1" target="_blank" rel="noopener noreferrer" className="underline">Message us on WhatsApp</a>.</p>
          </div>
        )}
      </div>
    </div>
  );
}

const KINDS: [string, string][] = [["", "All types"], ["guide", "Guides"], ["template", "Templates"], ["checklist", "Checklists"], ["download", "Downloads"], ["educational", "Learning"], ["tool", "Tools"]];

/** The searchable library: every published resource (the toolkits above plus guides, templates and checklists). */
function Library() {
  const all = Route.useLoaderData() as ResourceCard[];
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => { setQ(search.q ?? ""); }, [search.q]);
  const set = (patch: Partial<typeof search>) => navigate({ search: (prev) => { const n = { ...prev, ...patch } as Record<string, string | undefined>; for (const k of Object.keys(n)) if (!n[k]) delete n[k]; return n; }, replace: true, resetScroll: false });
  const cats = useMemo(() => [...new Set(all.map((r) => r.category))].sort(), [all]);
  const tags = useMemo(() => { const m = new Map<string, number>(); for (const r of all) for (const t of r.tags) m.set(t, (m.get(t) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 18).map(([t]) => t); }, [all]);
  const needle = (search.q ?? "").toLowerCase().trim();
  const shown = all.filter((r) => (!search.kind || r.kind === search.kind) && (!search.cat || r.category === search.cat) && (!search.tag || r.tags.includes(search.tag))
    && (!needle || `${r.title} ${r.summary} ${r.category} ${r.tags.join(" ")}`.toLowerCase().includes(needle)));
  return (
    <section id="library" aria-labelledby="library-h" className="mx-auto mt-24 max-w-6xl px-5">
      <h2 id="library-h" className="font-display text-3xl font-extrabold md:text-4xl">Resource library</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">Guides, templates and checklists for every service we offer. Search, or filter by type, topic or tag.</p>
      <form role="search" onSubmit={(e) => { e.preventDefault(); set({ q: q.trim() || undefined }); }} className="mt-6 flex max-w-xl items-center gap-2">
        <label htmlFor="res-q" className="sr-only">Search resources</label>
        <div className="relative flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input id="res-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search guides, templates, checklists…" className="input w-full pl-9" maxLength={80} /></div>
        <button type="submit" className="rounded-full bg-foreground px-5 py-2.5 text-sm font-semibold text-background">Search</button>
      </form>
      <div className="mt-4 flex flex-wrap gap-2" aria-label="Type">
        {KINDS.filter(([k]) => !k || all.some((r) => r.kind === k)).map(([k, l]) => <button key={k || "all"} type="button" aria-pressed={(search.kind ?? "") === k} onClick={() => set({ kind: k || undefined })} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${(search.kind ?? "") === k ? "bg-foreground text-background" : "border border-border hover:bg-muted"}`}>{l}</button>)}
        <label className="sr-only" htmlFor="res-cat">Topic</label>
        <select id="res-cat" value={search.cat ?? ""} onChange={(e) => set({ cat: e.target.value || undefined })} className="rounded-full border border-border bg-background px-3 py-1.5 text-xs">
          <option value="">All topics</option>{cats.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5" aria-label="Tags">
          {tags.map((t) => <button key={t} type="button" aria-pressed={search.tag === t} onClick={() => set({ tag: search.tag === t ? undefined : t })} className={`rounded-full px-2.5 py-1 text-xs ${search.tag === t ? "bg-[var(--emma-violet)] text-white" : "bg-muted text-muted-foreground hover:text-foreground"}`}>#{t}</button>)}
        </div>
      )}
      <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">{shown.length} resource{shown.length === 1 ? "" : "s"}</p>
      {shown.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">Nothing matches yet. <button type="button" className="font-semibold underline" onClick={() => { setQ(""); navigate({ search: {}, replace: true, resetScroll: false }); }}>Clear filters</button></p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (
            <li key={r.slug}>
              <Link to="/free-resources/$slug" params={{ slug: r.slug }} className="flex h-full flex-col rounded-3xl border border-border bg-card p-5 hover:border-[var(--emma-violet)]">
                <span className="text-2xl" aria-hidden="true">{r.icon}</span>
                <span className="mt-3 font-display text-lg font-bold leading-snug">{r.title}</span>
                <span className="mt-1 line-clamp-3 text-sm text-muted-foreground">{r.summary}</span>
                <span className="mt-auto pt-4 text-xs text-muted-foreground">{r.format}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
