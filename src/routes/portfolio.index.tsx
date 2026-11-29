import { createFileRoute, Link } from "@tanstack/react-router";
import { ClaimGate, ClaimTag } from "@/components/future/ClaimTag";
import { KineticText } from "@/components/future/Kinetic";
import { useMemo, useState } from "react";
import { LayoutGroup, motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, Megaphone, PlayCircle, Sparkles, Zap } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ProjectCard from "../components/portfolio/ProjectCard";
import ClientWall from "../components/portfolio/ClientWall";
import { useSettings } from "@/lib/site-settings";
import { useClaim } from "@/lib/claims";
import { liveProjects } from "@/lib/portfolio-live";
import { ADS, AUTOMATIONS, FEATURED, PROJECTS, SOCIAL_BEFORE_AFTER, VIDEOS, findProject, projectSlug } from "@/lib/portfolio-data";
import { buildWa } from "@/lib/leads";
import PublishingConcepts from "@/components/publishing/PublishingConcepts";
import { pageHead, breadcrumbLd, itemListLd } from "@/lib/seo";
import ShowcaseStrip from "@/components/showcase/ShowcaseStrip";

export const Route = createFileRoute("/portfolio/")({
  component: PortfolioPage,
  head: () =>
    pageHead({
      title: "Portfolio — Client Websites, Stores & Automation | EmmaForYou",
      description: "Websites, online stores, automation, social media and ad campaigns EmmaForYou has delivered for fashion brands, clinics, restaurants, estate agents and coaches.",
      path: "/portfolio",
      image: FEATURED[0].img,
      imageAlt: `${FEATURED[0].client} project by EmmaForYou`,
      jsonLd: [
        breadcrumbLd([{ name: "Home", path: "/" }, { name: "Portfolio", path: "/portfolio" }]),
        itemListLd("EmmaForYou client projects", PROJECTS.map((p) => ({ name: p.name, path: `/portfolio/${projectSlug(p.name)}` }))),
      ],
    }),
});

const enter = (delay = 0) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
});

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-80px" },
  transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
};

function PortfolioPage() {
  const categories = useMemo(() => ["All", ...Array.from(new Set(PROJECTS.map((p) => p.category)))], []);
  const [filter, setFilter] = useState("All");
  const settings = useSettings();
  const shown = liveProjects(settings).filter((p) => filter === "All" || p.category === filter);
  const videos = VIDEOS.filter((v) => v.url);
  const outcomeClaim = useClaim("portfolio-outcomes");

  return (
    <div className="bg-background text-foreground">
      <Navbar />
      <main id="main-content">
        {/* Hero */}
        <section className="hero-ink hero-x relative overflow-hidden" data-scroll>
          <div className="hero-ink-grid" aria-hidden="true" />
          <div className="hero-ink-glow" aria-hidden="true" />
          <div className="hero-x-horizon" aria-hidden="true" />
          <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-32 md:px-8 lg:pt-40">
            <motion.p {...enter(0)} className="hero-kicker"><span className="hero-kicker-dot" aria-hidden="true" />Portfolio</motion.p>
            <h1 className="hero-ink-title max-w-[18ch]"><KineticText text="Websites, stores and automation, built by EmmaForYou." shine={["EmmaForYou"]} /></h1>
            <motion.p {...enter(0.12)} className="hero-ink-sub">
              Websites, online stores, automation, social media and ads across fashion, real estate, hospitality, health, education and coaching.
            </motion.p>
            <motion.p {...enter(0.18)} className="mt-4 max-w-2xl text-sm text-[#b3b8dc]">
              Every item is labelled. <strong className="text-white">Verified client project</strong>: work and results confirmed with the client. <strong className="text-white">Client project · details awaiting client approval</strong>: project details are being confirmed with the client, so results and screenshots aren't shown yet. <strong className="text-white">Demonstration</strong>: working demos you can try in <Link to="/solutions" className="underline">Solutions</Link> and the <Link to="/tools" className="underline">free tools</Link>.
            </motion.p>
            <div className="mt-12">
              <ClientWall tone="ink" />
            </div>
          </div>
        </section>

        {/* Featured case studies */}
        <section className="py-24 md:py-32">
          <div className="mx-auto max-w-7xl space-y-24 px-5 md:px-8">
            {FEATURED.map((f, i) => {
              const p = findProject(projectSlug(f.client));
              return (
                <motion.article key={f.client} {...reveal} className={`pf-feature ${i % 2 ? "is-flipped" : ""}`}>
                  <Link to="/portfolio/$slug" params={{ slug: projectSlug(f.client) }} className="pf-feature-media pfx-media group" data-scroll data-tilt="3" aria-label={`${f.client} case study`}>
                    <img src={f.img} alt={`${f.client} project`} loading="lazy" className="pfx-img" />
                    <span className="pc-glare" aria-hidden="true" />
                    <span className="pf-feature-badge">{f.niche}</span>
                  </Link>
                  <div>
                    <ul className="flex flex-wrap gap-2">{f.tags.map((t) => <li key={t} className="pf-tag">{t}</li>)}</ul>
                    <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight md:text-4xl"><KineticText text={f.client} base={30} /></h2>
                    {p && <ClaimGate id="portfolio-urls"><p className="mt-1 text-sm text-muted-foreground">{p.url}</p></ClaimGate>}
<ClaimGate id="portfolio-outcomes"><div className="mt-6 flex items-baseline gap-3">
                      <span className="pf-metric pfx-metric">{f.metric}</span>
                      <span className="text-sm font-medium text-muted-foreground">{f.metricLabel}</span><ClaimTag id="portfolio-outcomes" className="ml-1 align-middle" />
                    </div></ClaimGate>
                    <p className="mt-5 max-w-xl leading-relaxed text-muted-foreground">{outcomeClaim.display === "hide" ? (p?.desc ?? f.desc) : f.desc}</p>
                    <Link to="/portfolio/$slug" params={{ slug: projectSlug(f.client) }} className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[color:var(--emma-violet)] hover:underline underline-offset-4">
                      Read the case study <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>

        {/* All projects */}
        <section id="projects" className="bg-secondary py-24 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl"><KineticText text="All projects" base={30} /></h2>
                <p className="mt-3 text-muted-foreground">Hover or tap a project for details. Open any project for the full story.</p>
              </div>
              <LayoutGroup>
                <div className="pf-filters" role="tablist" aria-label="Filter projects">
                  {categories.map((c) => (
                    <button key={c} role="tab" aria-selected={filter === c} onClick={() => setFilter(c)} className="pf-filter">
                      {filter === c && <motion.span layoutId="pf-filter-pill" className="pf-filter-pill" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                      <span className="relative">{c}</span>
                    </button>
                  ))}
                </div>
              </LayoutGroup>
            </div>
            <div key={filter} className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" role="tabpanel" aria-label={`${filter} projects`}>
              {shown.map((p, i) => <ProjectCard key={p.name} p={p} index={i} />)}
            </div>
          </div>
        </section>

        <ClaimGate id="portfolio-social">
        {/* Social transformations */}
        <section className="py-24 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <motion.div {...reveal} className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl"><KineticText text="Social media transformations" base={30} /></h2>
              <p className="mt-3 text-muted-foreground">Where each account started, and where we took it.</p>
            </motion.div>
            <div className="mt-10 grid gap-4 md:grid-cols-2">
              {SOCIAL_BEFORE_AFTER.map((s) => (
                <motion.div key={s.name} {...reveal} className="pf-social">
                  <p className="font-display font-semibold">{s.name}</p>
                  <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-stretch gap-3">
                    <div className="pf-social-col">
                      <span className="text-xs text-muted-foreground">Before</span>
                      <p className="mt-1 text-sm">{s.before}</p>
                    </div>
                    <span className="grid place-items-center text-muted-foreground"><ArrowRight className="h-4 w-4" /></span>
                    <div className="pf-social-col is-after" style={{ ["--c" as string]: s.color }}>
                      <span className="text-xs text-[color:var(--emma-violet)]">After</span>
                      <p className="mt-1 text-sm font-medium">{s.after}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        </ClaimGate>

        {/* Ad creatives */}
        <section className="band-ink bg-[#0b0d24] py-24 text-white md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <motion.div {...reveal} className="max-w-2xl">
              <p className="hero-kicker"><Megaphone className="h-4 w-4 text-[#3dd6f5]" /> Paid social & search</p>
              <h2 className="mt-4 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl"><KineticText text="Ad creative examples" base={30} /></h2>
              <p className="mt-3 text-[#b3b8dc]">Examples of the ad formats and copy we write. Performance figures are shown only where a client has approved them.</p>
            </motion.div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ADS.map((ad) => (
                <motion.div key={ad.headline} {...reveal} className="pf-ad">
                  <div className="flex items-center gap-2 text-xs text-[#8f94bf]">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[rgba(109,91,255,0.3)] text-[10px] font-bold text-white">E</span>
                    Sponsored · {ad.niche}
                  </div>
                  <p className="mt-4 font-display text-lg font-semibold text-white">{ad.headline}</p>
                  <p className="mt-2 text-sm text-[#b3b8dc]">{ad.body}</p>
                  <div className="mt-5 flex items-center justify-between gap-3">
                    <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0b0d24]">{ad.cta}</span>
                    <ClaimGate id="portfolio-ad-stats"><span className="text-xs text-[#7ee8fb]">{ad.stats}</span></ClaimGate>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Automation systems */}
        <section className="py-24 md:py-28">
          <div className="mx-auto max-w-7xl px-5 md:px-8">
            <motion.div {...reveal} className="max-w-2xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl"><KineticText text="Automation systems we build" base={30} /></h2>
              <p className="mt-3 text-muted-foreground">The building blocks behind our automation work. Try working versions in the <Link to="/solutions/automation" className="underline">automation demos</Link> and the <Link to="/ai-receptionist" className="underline">AI receptionist demo</Link>.</p>
            </motion.div>
            <ol className="mt-10 grid gap-3">
              {AUTOMATIONS.map((a, i) => (
                <motion.li key={a.title} {...reveal} className="pf-auto">
                  <span className="pf-auto-icon"><Zap className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-semibold">{a.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{a.desc}</p>
                  </div>
                  <ClaimGate id="portfolio-automation-metrics"><span className="pf-auto-metric">{a.metric}</span></ClaimGate>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        {/* Videos (shown once real recordings are added in portfolio-data) */}
        {videos.length > 0 && (
          <section className="bg-secondary py-24">
            <div className="mx-auto max-w-7xl px-5 md:px-8">
              <h2 className="font-display text-3xl font-semibold tracking-tight md:text-5xl"><KineticText text="Watch the transformations" base={30} /></h2>
              <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {videos.map((v) => (
                  <a key={v.title} href={v.url} target="_blank" rel="noopener noreferrer" className="pf-auto">
                    <PlayCircle className="h-6 w-6 text-[color:var(--emma-violet)]" />
                    <span className="flex-1 font-medium">{v.title}</span>
                    <span className="text-xs text-muted-foreground">{v.duration}</span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Publishing concepts: live-rendered demos, labelled — not client work */}
        <PublishingConcepts />

        {/* CTA */}
        <section className="hero-ink relative overflow-hidden">
          <div className="hero-ink-glow" aria-hidden="true" />
          <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 py-24 text-center md:py-32">
            <Sparkles className="h-6 w-6 text-[#3dd6f5]" />
            <h2 className="mt-5 font-display text-3xl font-semibold tracking-tight text-white md:text-5xl"><KineticText text="Want results like these for your business?" base={30} /></h2>
            <p className="mt-4 max-w-xl text-[#b3b8dc]">Tell us what you're building. You'll get a clear plan and a fixed quote.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link to="/intake" className="btn-gold inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-[15px]">Start a project <ArrowUpRight className="h-4 w-4" /></Link>
              <a href={buildWa("Hi Emmanuel! I saw your portfolio and I'd like something similar for my business.")} target="_blank" rel="noopener noreferrer" className="hero-ghost-btn">Chat on WhatsApp</a>
            </div>
          </div>
        </section>
        <ShowcaseStrip inset min={1} title="Built by visitors with our AI tools (not client work)" />
      </main>
      <Footer />
    </div>
  );
}
