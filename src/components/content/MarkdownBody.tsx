import { Link } from "@tanstack/react-router";

/**
 * Renders the content engine's markdown subset (same rules as the blog: ## / ### headings, "- " and "1. " lists,
 * "> " quotes, one "!> " callout, **bold**, [links](/path or https://…), simple tables). No raw HTML is ever rendered.
 */
export function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**") && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    const link = p.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const [, label, href] = link;
      const cls = "font-semibold text-[color:var(--emma-violet)] underline decoration-[color:var(--emma-violet)]/30 underline-offset-4 hover:decoration-[color:var(--emma-violet)]";
      if (href.startsWith("/")) return <Link key={i} to={href} className={cls}>{label}</Link>;
      if (/^https:\/\//.test(href)) return <a key={i} href={href} target="_blank" rel="noopener noreferrer" className={cls}>{label}</a>;
      return <span key={i}>{label}</span>;
    }
    return <span key={i}>{p}</span>;
  });
}

export default function MarkdownBody({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, "").split(/\n\n+/);
  return (
    <div className="space-y-5 text-[1.02rem] leading-relaxed text-foreground">
      {blocks.map((b, i) => {
        const t = b.trim();
        if (!t) return null;
        if (t.startsWith("### ")) return <h3 key={i} className="mt-8 font-display text-xl font-bold">{t.replace(/^###\s+/, "")}</h3>;
        if (t.startsWith("## ")) {
          const [head, ...rest] = t.split("\n");
          return (
            <div key={i}>
              <h2 className="mt-10 font-display text-2xl font-bold">{head.replace(/^##\s+/, "")}</h2>
              {rest.length > 0 && <MarkdownBody body={rest.join("\n")} />}
            </div>
          );
        }
        if (t.startsWith("!> ")) return <aside key={i} className="rounded-2xl border border-[color:var(--emma-violet)]/30 bg-[color:var(--emma-violet)]/5 p-5">{inline(t.replace(/^!>\s+/gm, ""))}</aside>;
        if (t.startsWith("> ")) return <blockquote key={i} className="border-l-4 border-foreground/40 pl-4 italic text-muted-foreground">{t.replace(/^>\s+/gm, "")}</blockquote>;
        if (/^\d+\.\s/.test(t)) return <ol key={i} className="ml-5 list-decimal space-y-2">{t.split("\n").map((l, j) => <li key={j}>{inline(l.replace(/^\d+\.\s+/, ""))}</li>)}</ol>;
        if (t.startsWith("- ")) return <ul key={i} className="ml-5 list-disc space-y-2">{t.split("\n").map((l, j) => <li key={j}>{inline(l.replace(/^-\s+(\[[ x]\]\s+)?/, ""))}</li>)}</ul>;
        return <p key={i}>{inline(t)}</p>;
      })}
    </div>
  );
}
