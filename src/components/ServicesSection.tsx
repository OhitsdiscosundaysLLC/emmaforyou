import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import SectionHead from "./future/SectionHead";
import { catalog, withOverrides } from "@/lib/service-catalog";
import { useSettings } from "@/lib/site-settings";

export type Kind = "ai" | "web" | "email" | "social" | "ads" | "ecom" | "app" | "ux" | "web3" | "book" | "game" | "space" | "write" | "motion";

const SERVICES: { kind: Kind; slug: string; id: string; name: string; desc: string; tags: string[]; to?: string }[] = [
  { kind: "ai", slug: "ai-automation", id: "service-ai", name: "AI Automation & Business Workflows", desc: "Follow-ups, bookings, lead capture and reports that run without anyone copying and pasting: WhatsApp, email, your CRM and calendar, connected.", tags: ["Follow-up", "Bookings", "CRM", "Reports"] },
  { kind: "web", slug: "website-design", id: "service-web", name: "Website Design & Development", desc: "Small business websites with clear services and prices, booking or enquiry forms, WhatsApp chat and analytics. See a free prototype first.", tags: ["Design", "Development", "SEO groundwork"] },
  { kind: "ux", slug: "website-redesign", id: "service-redesign", name: "Website Redesign & Optimisation", desc: "Redesign your current site without losing what Google already knows: content carried over, page addresses kept or redirected. Start with a free audit.", tags: ["Audit", "Redesign", "Speed"], to: "/expertise/website-redesign" },
  { kind: "email", slug: "ai-receptionist", id: "service-receptionist", name: "AI Receptionist & Customer Messaging", desc: "Answers customer questions and books appointments 24/7 on WhatsApp, Instagram and your website, and hands tricky conversations to you. Try the live demo.", tags: ["WhatsApp", "Instagram", "Website chat"], to: "/ai-receptionist" },
  { kind: "ecom", slug: "ecommerce", id: "service-ecommerce", name: "Ecommerce & Shopify", desc: "Store setup and redesigns, product pages, payments and shipping, abandoned-cart and post-purchase flows.", tags: ["Shopify", "Product pages", "Automation"] },
  { kind: "app", slug: "app-development", id: "service-app", name: "Business Apps & Custom Software", desc: "Booking apps, client portals, dashboards and internal tools built around how your team works. Try working demos before you decide.", tags: ["Portals", "Dashboards", "Mobile-first"] },
];

/** Genuine services kept one click away, below the core six. */
const MORE: { name: string; to: string }[] = [
  { name: "Email marketing", to: "/services/email-marketing" },
  { name: "Social media management", to: "/services/social-media" },
  { name: "Paid ads (Meta & Google)", to: "/services/ad-marketing" },
  { name: "SEO", to: "/expertise/seo" },
  { name: "UI/UX design", to: "/expertise/ui-ux-design" },
  { name: "WordPress", to: "/expertise/wordpress" },
  { name: "Web3 & smart contracts", to: "/expertise/web3-development" },
  { name: "eBook publishing", to: "/services/ebook-publishing" },
  { name: "Game design & development", to: "/services/game-design-development" },
  { name: "Architecture, interior & 3D design", to: "/services/architecture-interior-3d-design" },
  { name: "Writing, editing & translation", to: "/services/writing-translation" },
  { name: "Video & animation", to: "/services/video-animation" },
  { name: "Business consulting", to: "/expertise/business-consulting" },
];

/**
 * Services as a bento of seven distinct worlds: each service has its own colour and a small live
 * scene (pure SVG + CSS) that shows what it does — an AI network passing messages, a page being
 * assembled, emails in flight, posts fanning out, ad bars rising, a basket filling, app screens
 * swiping. Cards tilt towards the pointer; scenes stand still with reduced motion.
 */
export default function ServicesSection() {
  const settings = useSettings();
  const count = withOverrides(catalog(), settings).length;
  const shown = SERVICES.map((s) => { const o = settings[`service:svc-${s.slug}`] ?? (s.to ? settings[`service:exp-${s.slug}`] : undefined); return o?.hidden ? null : { ...s, name: o?.name || s.name, desc: o?.short || s.desc }; }).filter(Boolean) as typeof SERVICES;
  return (
    <section id="services" className="sv section-padding" aria-labelledby="sv-h">
      <div className="mx-auto max-w-7xl">
        <SectionHead id="sv-h" align="center" className="max-w-3xl" kicker="What we do" title="Websites, AI Automation & Digital Growth for Businesses" shine={["AI", "Automation"]}
          sub="Six core services. Most come with a free tool or live demo, so you can see the work before you pay for it." />

        <ul className="sv-bento grid mt-14">
          {shown.map((s) => (
            <li key={s.slug} id={s.id} className={`sv-card sv-${s.kind}`} data-tilt="4">
              <div className="sv-scene" aria-hidden="true"><Scene kind={s.kind} /></div>
              <div className="sv-body">
                <h3 className="font-display text-lg font-semibold text-foreground md:text-xl">
                  {s.to ? <Link to={s.to} className="sv-link">{s.name}</Link> : <Link to="/services/$slug" params={{ slug: s.slug }} className="sv-link">{s.name}</Link>}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={`${s.name} includes`}>
                  {s.tags.map((t) => <li key={t} className="sv-tag">{t}</li>)}
                </ul>
                <span className="sv-more">Learn more about {s.name} <ArrowUpRight className="h-4 w-4" aria-hidden="true" /></span>
              </div>
            </li>
          ))}
        </ul>
        <nav aria-label="More services" className="mt-8 text-center">
          <p className="text-sm font-semibold text-foreground">Also from EmmaForYou</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2">
            {MORE.map((m) => <li key={m.to}><Link to={m.to} className="sv-tag inline-block">{m.name}</Link></li>)}
          </ul>
        </nav>
        <div className="mt-6 text-center">
          <a href="#service-explorer" className="nav-ghost h-auto px-6 py-3">See all {count} services, expertise areas and solutions <span aria-hidden="true">↓</span></a>
        </div>
      </div>
    </section>
  );
}

/** The small live scene for each service (also used in the service page heroes). */
export function Scene({ kind }: { kind: Kind }) {
  switch (kind) {
    case "ai":
      return (
        <svg viewBox="0 0 320 180" className="sv-svg">
          {[[40, 50], [40, 130], [160, 30], [160, 90], [160, 150], [280, 60], [280, 120]].map(([x, y], i) => <circle key={i} className="sv-node" cx={x} cy={y} r={i === 3 ? 14 : 7} style={{ ["--i" as string]: i }} />)}
          {["M40 50 L160 30", "M40 50 L160 90", "M40 130 L160 90", "M40 130 L160 150", "M160 30 L280 60", "M160 90 L280 60", "M160 90 L280 120", "M160 150 L280 120"].map((d, i) => (
            <g key={d}><path className="sv-edge" d={d} /><path className="sv-pulse" d={d} pathLength={1} style={{ ["--i" as string]: i }} /></g>
          ))}
        </svg>
      );
    case "web":
      return (
        <div className="svw">
          <div className="svw-bar"><i /><i /><i /><b /></div>
          <div className="svw-hero"><span /><span /><em /></div>
          <div className="svw-cols"><span /><span /><span /></div>
        </div>
      );
    case "email":
      return (
        <div className="sve">
          {[0, 1, 2].map((i) => <span key={i} className="sve-env" style={{ ["--i" as string]: i }}><svg viewBox="0 0 40 28"><rect x="1" y="1" width="38" height="26" rx="5" /><path d="M2 3 L20 16 L38 3" /></svg></span>)}
          <span className="sve-inbox" />
        </div>
      );
    case "social":
      return (
        <div className="svs">
          {[0, 1, 2].map((i) => <span key={i} className="svs-post" style={{ ["--i" as string]: i }}><i /><b /></span>)}
          {[0, 1, 2, 3].map((i) => <span key={i} className="svs-heart" style={{ ["--i" as string]: i }}>♥</span>)}
        </div>
      );
    case "ads":
      return (
        <div className="sva">
          {[38, 52, 46, 70, 64, 88].map((h, i) => <span key={i} style={{ ["--h" as string]: `${h}%`, ["--i" as string]: i }} />)}
          <svg viewBox="0 0 100 40" preserveAspectRatio="none"><path pathLength={1} d="M2 34 L20 28 L36 30 L52 18 L70 20 L96 6" /></svg>
        </div>
      );
    case "ecom":
      return (
        <div className="svc">
          {[0, 1, 2].map((i) => <span key={i} className="svc-item" style={{ ["--i" as string]: i }} />)}
          <span className="svc-bag"><svg viewBox="0 0 48 48"><path d="M10 16 h28 l-3 26 h-22 z" /><path d="M18 16 a6 6 0 0 1 12 0" /></svg></span>
        </div>
      );
    case "ux":
      return (
        <div className="svu">
          <span className="svu-frame"><i /><i /><i /><b /></span>
          <span className="svu-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 3l7 17 2.5-7.5L21 10z" /></svg></span>
        </div>
      );
    case "web3":
      return (
        <div className="svb">
          {[0, 1, 2, 3].map((i) => <span key={i} className="svb-block" style={{ ["--i" as string]: i }}><i /></span>)}
        </div>
      );
    case "book":
      return (
        <div className="svk">
          <span className="svk-book"><span className="svk-page" /><span className="svk-page" /><span className="svk-page" /><span className="svk-cover"><i /><b /></span></span>
          {[0, 1, 2].map((i) => <span key={i} className="svk-spark" style={{ ["--i" as string]: i }} />)}
        </div>
      );
    case "game":
      // A tiny level: platforms, coins, a jumping player and a score bar.
      return (
        <svg viewBox="0 0 320 180" className="sv-svg svg-game">
          <rect className="svg-game-hud" x="16" y="14" width="78" height="8" rx="4" />
          <rect className="svg-game-hud-fill" x="16" y="14" width="78" height="8" rx="4" />
          {[[24, 150, 96], [140, 120, 70], [234, 92, 70]].map(([x, y, w], i) => <rect key={i} className="svg-game-plat" x={x} y={y} width={w} height="10" rx="5" />)}
          {[[170, 96], [262, 68], [290, 68]].map(([x, y], i) => <circle key={i} className="svg-game-coin" cx={x} cy={y} r="6" style={{ ["--i" as string]: i }} />)}
          <g className="svg-game-player"><rect x="52" y="122" width="22" height="26" rx="6" /><circle cx="68" cy="131" r="2.5" /></g>
        </svg>
      );
    case "space":
      // A floor plan drawing itself, then the building rising in isometric 3D.
      return (
        <svg viewBox="0 0 320 180" className="sv-svg svg-space">
          <path className="svg-space-plan" pathLength={1} d="M28 138 L118 138 L118 70 L28 70 Z M28 104 L78 104 L78 138 M78 70 L78 92 M118 104 L96 104" />
          <g className="svg-space-block">
            <path className="svg-space-top" d="M196 58 L246 34 L296 58 L246 82 Z" />
            <path className="svg-space-left" d="M196 58 L246 82 L246 146 L196 122 Z" />
            <path className="svg-space-right" d="M246 82 L296 58 L296 122 L246 146 Z" />
            {[0, 1, 2].map((i) => <rect key={i} className="svg-space-win" x={206 + i * 12} y={78 + i * 6} width="7" height="12" rx="1.5" />)}
          </g>
          <path className="svg-space-arrow" d="M134 104 L176 104 M168 97 L176 104 L168 111" />
        </svg>
      );
    case "write":
      // A page being written, with the languages it can be translated into.
      return (
        <div className="svx-write">
          <span className="svw-page">{[92, 78, 86, 60, 72].map((w, i) => <i key={i} style={{ ["--w" as string]: `${w}%`, ["--i" as string]: i }} />)}<b /></span>
          <span className="svw-langs">{["EN", "FR", "ES", "DE"].map((l, i) => <em key={l} style={{ ["--i" as string]: i }}>{l}</em>)}</span>
        </div>
      );
    case "motion":
      // A playing clip: a shape moving between keyframes along a timeline.
      return (
        <svg viewBox="0 0 320 180" className="sv-svg svg-motion">
          <rect className="svg-motion-frame" x="40" y="18" width="240" height="112" rx="12" />
          <circle className="svg-motion-ball" cx="80" cy="74" r="16" />
          <path className="svg-motion-trail" d="M80 74 C 130 20, 190 128, 240 74" />
          <rect className="svg-motion-track" x="40" y="148" width="240" height="6" rx="3" />
          {[0, 1, 2, 3].map((i) => <path key={i} className="svg-motion-key" d={`M${70 + i * 60} 145 l6 6 l-6 6 l-6 -6 Z`} />)}
          <rect className="svg-motion-head" x="40" y="140" width="3" height="22" rx="1.5" />
        </svg>
      );
    case "app":
      return (
        <div className="svp">
          <span className="svp-phone"><span className="svp-screens"><i /><i /><i /></span></span>
          <span className="svp-phone svp-back" />
        </div>
      );
  }
}
