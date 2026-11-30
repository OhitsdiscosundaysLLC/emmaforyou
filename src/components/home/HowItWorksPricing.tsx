import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import SectionHead from "../future/SectionHead";
import { TIERS } from "@/lib/pricing-data";

/**
 * "How it works" + "what it costs" on the homepage. Steps describe the real delivery process (free tool or call →
 * fixed plan/quote → build → launch and care); timelines are the ones published on the service pages. Prices come
 * only from pricing-data (never hard-coded), and claims that need evidence (e.g. guarantees) are not repeated here.
 */
const STEPS = [
  { n: "1", title: "See it first", body: "Build a free prototype, run the website audit or try the AI receptionist. Or book a free 30-minute call." },
  { n: "2", title: "Agree a plan and a price", body: "A monthly plan from the list below, or a fixed quote for one-off projects, before any work starts." },
  { n: "3", title: "We build it", body: "Most small business websites take 2–4 weeks; an AI receptionist usually goes live in 2–3 weeks, tested on real conversations." },
  { n: "4", title: "Launch and improve", body: "Analytics and enquiry tracking are set up at launch, with performance reports and strategy calls on the plans that include them." },
];

/** Features that need verification before they are advertised (see lib/claims.ts). */
const HOLD = /guarantee/i;

export default function HowItWorksPricing() {
  return (
    <section id="how-it-works" className="section-padding" aria-labelledby="hiw-h">
      <div className="mx-auto max-w-7xl">
        <SectionHead id="hiw-h" align="center" className="max-w-3xl" kicker="How it works" title="From first idea to a live system, in four steps" shine={["four", "steps"]}
          sub="No long contracts. You see work before you pay for it, and you know the price before anything is built." />

        <ol className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="relative rounded-2xl border border-border bg-card p-6 shadow-[var(--shadow-card)]">
              <span className="font-display text-4xl font-bold text-[color:var(--emma-violet)] opacity-80" aria-hidden="true">{s.n}</span>
              <h3 className="mt-2 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>

        <div className="mt-16 text-center">
          <h3 className="font-display text-2xl font-semibold md:text-3xl">What it costs</h3>
          <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">Published monthly plans. Ad spend is paid to Meta or Google directly. One-off websites, stores and apps get a fixed quote after a free call.</p>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TIERS.map((t) => {
            const custom = "custom" in t && t.custom;
            return (
              <li key={t.name} className={`flex flex-col rounded-2xl border bg-card p-6 ${t.popular ? "border-[color:var(--emma-violet)] shadow-[var(--shadow-card)]" : "border-border"}`}>
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-display text-lg font-semibold">{t.name}</h4>
                  {t.popular && <span className="rounded-full bg-[color:var(--emma-violet)] px-2.5 py-0.5 text-xs font-semibold text-white">Most popular</span>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{t.audience}</p>
                <p className="mt-4 font-display text-3xl font-bold">{custom ? "Custom" : <>${t.monthly}<span className="text-base font-medium text-muted-foreground">/mo</span></>}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm">
                  {t.features.filter((f) => !HOLD.test(f)).slice(0, 4).map((f) => (
                    <li key={f} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--emma-violet)]" aria-hidden="true" />{f}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link to="/pricing" className="btn-primary-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm" data-track="home_pricing_full">
            Compare every plan <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/proposal" className="nav-ghost h-auto px-6 py-3 text-sm" data-track="home_pricing_proposal">Get an instant proposal</Link>
          <Link to="/book" className="nav-ghost h-auto px-6 py-3 text-sm" data-track="home_pricing_call">Ask for a fixed quote</Link>
        </div>
      </div>
    </section>
  );
}
