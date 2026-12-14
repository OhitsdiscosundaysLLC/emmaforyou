import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { KineticText } from "@/components/future/Kinetic";
import React, { useEffect, useState } from "react";
import { canSpeak, speakLong, stopSpeaking } from "@/lib/use-voice";
import { Headphones, Square, Wrench } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { getKnowledgeArticle } from "@/lib/knowledge-server";
import MarkdownBody from "@/components/content/MarkdownBody";
import { supabase } from "@/integrations/supabase/client";
import { buildWa } from "@/lib/leads";
import { serviceForTopic } from "@/lib/topic-service";
import { pageHead, breadcrumbLd, articleLd, describe, withBrand } from "@/lib/seo";

/** The free tool that matches each topic, so readers can act on the article straight away. */
const TOPIC_TOOL: Record<string, { to: string; name: string; does: string }> = {
  "AI Automation": { to: "/ai-receptionist", name: "AI receptionist", does: "Type in your own business and chat with your own AI receptionist." },
  "Website & SEO": { to: "/website-audit", name: "Website audit", does: "Score your homepage on speed, search, mobile, conversion and trust." },
  "Email Marketing": { to: "/email-generator", name: "Email sequence generator", does: "Get a 5-email sequence for your business, plus WhatsApp versions." },
  "Business Growth": { to: "/goal-planner", name: "90-day goal planner", does: "Turn your goal into a week-by-week plan you can add to your calendar." },
  "Ecommerce": { to: "/ecommerce/plan", name: "Ecommerce plan", does: "Map your store's next steps from where you are today." },
  "Paid Advertising": { to: "/roi-calculator", name: "ROI calculator", does: "See what more replies and better follow-up could be worth before you spend." },
  "Social Media": { to: "/growth-quiz", name: "Growth quiz", does: "Find the gaps holding your marketing back in two minutes." },
};

export const Route = createFileRoute("/knowledge-base/$slug")({
  component: ArticlePage,
  loader: async ({ params }) => {
    const found = await getKnowledgeArticle({ data: params.slug });
    if (!found) throw notFound();
    return found;
  },
  notFoundComponent: () => (
    <div className="min-h-screen bg-background"><Navbar /><main id="main-content" className="pt-40 text-center"><h1 className="font-display text-3xl font-bold"><KineticText text="Article not found" base={60} /></h1><Link to="/knowledge-base" className="mt-4 inline-block text-sm underline">Back to knowledge base</Link></main></div>
  ),
  head: ({ loaderData }) =>
    loaderData
      ? pageHead({
          title: loaderData.sharesBlogTitle
            ? withBrand(`${loaderData.article.title.split(":")[0]} — Small Business Guide`)
            : withBrand(loaderData.article.title),
          description: describe(loaderData.article.excerpt, loaderData.article.body),
          path: `/knowledge-base/${loaderData.article.slug}`,
          type: "article",
          jsonLd: [
            breadcrumbLd([{ name: "Home", path: "/" }, { name: "Knowledge base", path: "/knowledge-base" }, { name: loaderData.article.title, path: `/knowledge-base/${loaderData.article.slug}` }]),
            articleLd({
              headline: loaderData.article.title,
              description: describe(loaderData.article.excerpt, loaderData.article.body),
              path: `/knowledge-base/${loaderData.article.slug}`,
              section: loaderData.article.category,
            }),
          ],
        })
      : { meta: [{ title: "Guide not found — EmmaForYou" }, { name: "robots", content: "noindex" }] },
});

function ArticlePage() {
  const { article, related } = Route.useLoaderData();
  const [voted, setVoted] = useState<null | boolean>(null);

  async function vote(helpful: boolean) {
    setVoted(helpful);
    try { await supabase.from("knowledge_feedback").insert({ article_slug: article.slug, helpful }); } catch { /* ignore */ }
  }

  // very simple markdown -> html (h2, p, ul/ol)
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24">
        <article className="mx-auto max-w-3xl px-5">
          <Link to="/knowledge-base" className="text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground">← Knowledge base</Link>
          <div className="mt-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <span>{article.category}</span><span>·</span><span>{article.difficulty}</span><span>·</span><span>{article.readMin} min read</span>
          </div>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight md:text-5xl">{article.title}</h1>
          <p className="mt-4 text-lg text-muted-foreground">{article.excerpt}</p>

          <ListenButton text={`${article.title}. ${article.body}`} />

          <div className="prose-emma mt-10 space-y-5 text-foreground">
            {"automated" in article && article.automated ? <MarkdownBody body={article.body} /> : renderBody(article.body)}
          </div>

          {"sources" in article && article.automated && (
            <section aria-labelledby="kb-sources-h" className="mt-10 rounded-2xl border border-border bg-card p-5">
              <h2 id="kb-sources-h" className="font-display text-lg font-bold">Sources</h2>
              {article.sources && article.sources.length > 0 && (
                <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                  {article.sources.map((src) => (
                    <li key={src.url}><a href={src.url} target="_blank" rel="noopener noreferrer" className="font-medium underline decoration-border underline-offset-2">{src.title}</a><span className="text-muted-foreground"> — {src.publisher}</span></li>
                  ))}
                </ol>
              )}
              <p className="mt-3 text-xs text-muted-foreground">This guide was drafted with AI from the sources above and published only after passing 20 automated checks (every figure must appear in the sources, links must work, nothing invented). Spotted an error? <Link to="/contact" className="underline">Tell us</Link> and we'll correct it.</p>
            </section>
          )}

          {TOPIC_TOOL[article.category] && (
            <div className="mt-12 flex flex-col gap-4 rounded-2xl border border-[var(--emma-violet)]/40 bg-[var(--emma-violet)]/5 p-5 sm:flex-row sm:items-center" data-article-tool>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--emma-violet)] text-white"><Wrench className="h-5 w-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--emma-violet)]">Put this into practice · free</p>
                <p className="mt-0.5 font-semibold">{TOPIC_TOOL[article.category].name}</p>
                <p className="text-sm text-muted-foreground">{TOPIC_TOOL[article.category].does}</p>
              </div>
              <Link to={TOPIC_TOOL[article.category].to} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-foreground px-5 text-sm font-semibold text-background">Try it free</Link>
            </div>
          )}

          <div className="mt-8 rounded-2xl border border-border bg-card p-6 text-center">
            <p className="font-display text-base font-bold">Was this article helpful?</p>
            {voted === null ? (
              <div className="mt-3 flex justify-center gap-3">
                <button onClick={() => vote(true)} className="rounded-full border border-border px-5 py-2 text-sm font-medium hover:bg-foreground hover:text-background">👍 Yes</button>
                <button onClick={() => vote(false)} className="rounded-full border border-border px-5 py-2 text-sm font-medium hover:bg-foreground hover:text-background">👎 No</button>
              </div>
            ) : <p className="mt-2 text-sm text-muted-foreground">Thanks for the feedback!</p>}
          </div>

          <div className="mt-10 rounded-3xl p-1" style={{ background: "var(--gradient-brand)" }}>
            <div className="rounded-[22px] bg-card p-6 md:p-8 text-center">
              <h3 className="font-display text-xl font-bold">Want us to do this for you?</h3>
              <p className="mt-2 text-sm text-muted-foreground">We implement everything in this article — and a lot more — for businesses worldwide.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Link to={serviceForTopic(article.category).to} className="inline-flex items-center gap-2 rounded-full border border-border px-6 py-3 text-sm font-semibold hover:border-[color:var(--emma-violet)]">How our {serviceForTopic(article.category).label} service works</Link>
                <a href={buildWa(`Hi! I read "${article.title}" — I'd love help implementing this.`)} target="_blank" rel="noopener noreferrer" className="btn-primary-gradient inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white">Talk to a strategist →</a>
              </div>
            </div>
          </div>

          {related.length > 0 && (
            <div className="mt-14">
              <h3 className="font-display text-sm font-bold uppercase tracking-widest text-muted-foreground">Related articles</h3>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {related.map((r) => (
                  <Link key={r.slug} to="/knowledge-base/$slug" params={{ slug: r.slug }} className="rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                    <p className="font-display text-sm font-bold leading-snug">{r.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{r.readMin} min</p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </article>
      </main>
      <Footer />
    </div>
  );
}

function renderBody(body: string) {
  // Split into lines and group into blocks: heading | list | paragraph
  const lines = body.split(/\n/);
  const out: React.ReactNode[] = [];
  let para: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length) {
      out.push(
        <p key={`p-${out.length}`} className="leading-relaxed">
          {renderInline(para.join(" "))}
        </p>,
      );
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      const Tag = list.type === "ul" ? "ul" : "ol";
      out.push(
        <Tag
          key={`l-${out.length}`}
          className={`ml-5 ${list.type === "ul" ? "list-disc" : "list-decimal"} space-y-1`}
        >
          {list.items.map((it, i) => (
            <li key={i}>{renderInline(it)}</li>
          ))}
        </Tag>,
      );
      list = null;
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    if (line.startsWith("## ")) {
      flushPara();
      flushList();
      out.push(
        <h2 key={`h-${out.length}`} className="font-display text-2xl font-bold mt-8">
          {line.replace(/^##\s+/, "")}
        </h2>,
      );
      continue;
    }
    const ol = line.match(/^(\d+)\.\s+(.*)$/);
    if (ol) {
      flushPara();
      if (!list || list.type !== "ol") {
        flushList();
        list = { type: "ol", items: [] };
      }
      list.items.push(ol[2]);
      continue;
    }
    if (line.startsWith("- ")) {
      flushPara();
      if (!list || list.type !== "ul") {
        flushList();
        list = { type: "ul", items: [] };
      }
      list.items.push(line.replace(/^-\s+/, ""));
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return out;
}

/** **bold** and [label](/internal-path) inside paragraphs and list items (external links open in a new tab). */
function renderInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const cls = "font-semibold text-[color:var(--emma-violet)] underline decoration-[color:var(--emma-violet)]/30 underline-offset-4 hover:decoration-[color:var(--emma-violet)]";
      return href.startsWith("/") ? <Link key={i} to={href} className={cls}>{label}</Link> : <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{label}</a>;
    }
    return p;
  });
}

/** "Listen to this article" with the browser's own voice (in the visitor's language setting). */
function ListenButton({ text }: { text: string }) {
  const [ok, setOk] = useState(false);
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setOk(canSpeak()); return () => stopSpeaking(); }, []);
  if (!ok) return null;
  const minutes = Math.max(1, Math.round(text.split(/\s+/).length / 160));
  return (
    <button type="button" aria-pressed={playing} data-listen onClick={() => { if (playing) { stopSpeaking(); setPlaying(false); } else if (speakLong(text, () => setPlaying(false))) setPlaying(true); }}
      className="mt-6 inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-[var(--emma-violet)]">
      {playing ? <Square className="h-4 w-4" aria-hidden="true" /> : <Headphones className="h-4 w-4" aria-hidden="true" />}
      {playing ? "Stop reading" : `Listen to this article (${minutes} min)`}
    </button>
  );
}
