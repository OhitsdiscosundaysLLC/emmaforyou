import { BookOpen, ShieldCheck, Sparkles, UserRound } from "lucide-react";
import SectionHead from "../future/SectionHead";
import EmmaChat from "../tools/EmmaChat";

/**
 * Homepage "Emma AI" section (master spec part 2): the second section, right after the hero. The chat is the same
 * conversation as the floating Ask Emma AI button, answered from the site's own pages with sources shown.
 * Owner switch: control room → Content → Homepage → "home-emma-ai".
 */
export default function EmmaAISection() {
  return (
    <section id="emma-ai" className="section-padding" aria-labelledby="emma-ai-h" data-no-reveal>
      <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div>
          <SectionHead id="emma-ai-h" kicker={<><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Emma AI</>}
            title="Tell Emma AI what you want to achieve." shine={["Emma", "AI"]}
            sub="Your EmmaForYou assistant explains our services in plain language, helps you work out what your business actually needs, compares options and gets your project started." />
          <ul className="mt-6 space-y-3 text-sm text-muted-foreground">
            <li className="flex gap-3"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--emma-violet)]" aria-hidden="true" /><span>Answers come from our own service pages, published prices and guides, and each answer shows the pages it used.</span></li>
            <li className="flex gap-3"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--emma-violet)]" aria-hidden="true" /><span>No invented prices, timelines or guarantees. If something needs a quote, Emma says so and helps you prepare the brief.</span></li>
            <li className="flex gap-3"><UserRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--emma-violet)]" aria-hidden="true" /><span>If Emma isn't sure, she offers to pass your question to the EmmaForYou team, with your permission.</span></li>
          </ul>
        </div>
        <div className="flex h-[600px] max-h-[80vh] min-h-[460px] flex-col overflow-hidden rounded-[24px] border border-border bg-card shadow-[var(--shadow-card)]" data-emma-inline>
          <EmmaChat variant="inline" starterCount={10} />
        </div>
      </div>
    </section>
  );
}
