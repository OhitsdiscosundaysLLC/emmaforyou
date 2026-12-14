/**
 * Website audit, step 2: "Check your key pages". Finds the site's important pages from its homepage, lets the
 * visitor pick up to six (or type their own same-site paths), checks each one for search and mobile basics, and
 * exports the whole audit as a CSV fix list, a Markdown checklist or JSON. Nothing is saved or published.
 */
import { useEffect, useId, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileDown, FileSpreadsheet, FileText, Loader2, Plus, X, XCircle } from "lucide-react";
import { MAX_PAGES, samesitePage, toCsv, toMarkdown, type Candidate, type PageResult } from "@/lib/audit-pages";
import type { AuditResult } from "@/lib/audit";
import { track } from "@/lib/analytics";

type Phase = "idle" | "finding" | "ready" | "checking" | "done";
const ICON = { pass: CheckCircle2, warn: AlertTriangle, fail: XCircle } as const;
const TONE = { pass: "text-[#16a34a]", warn: "text-[#b45309]", fail: "text-[#dc2626]" } as const;

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function AuditKeyPages({ r }: { r: AuditResult }) {
  const id = useId();
  const home = useMemo(() => new URL(r.finalUrl), [r.finalUrl]);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [results, setResults] = useState<PageResult[] | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | null>(null);

  // A new homepage audit starts this step over.
  useEffect(() => { setPhase("idle"); setCandidates([]); setPicked([]); setResults(null); setError(null); }, [r.finalUrl, r.fetchedAt]);

  const post = async (body: unknown) => {
    const res = await fetch("/api/audit-pages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(typeof data?.message === "string" ? data.message : "Something went wrong. Please try again.");
    return data;
  };

  const find = async () => {
    setPhase("finding"); setError(null);
    try {
      const d = await post({ action: "discover", url: r.finalUrl });
      setCandidates(d.pages ?? []); setPicked((d.suggested ?? []).slice(0, MAX_PAGES));
      setPhase("ready");
    } catch (e) { setError((e as Error).message); setPhase("idle"); }
  };

  const addCustom = () => {
    const u = samesitePage(custom, home);
    if (!u) { setCustomError(`Enter a page on ${home.hostname}, like /contact.`); return; }
    const key = u.toString();
    if (picked.includes(key)) { setCustomError("That page is already in the list."); return; }
    if (picked.length >= MAX_PAGES) { setCustomError(`You can check up to ${MAX_PAGES} pages at a time.`); return; }
    if (!candidates.some((c) => c.url === key)) setCandidates((c) => [{ url: key, path: u.pathname, label: "Added by you", priority: 99 }, ...c]);
    setPicked((p) => [...p, key]); setCustom(""); setCustomError(null);
  };

  const toggle = (url: string) => setPicked((p) => p.includes(url) ? p.filter((x) => x !== url) : p.length >= MAX_PAGES ? p : [...p, url]);

  const check = async () => {
    if (!picked.length) { setError("Choose at least one page."); return; }
    setPhase("checking"); setError(null);
    try {
      const d = await post({ action: "check", url: r.finalUrl, pages: picked, homeTitle: r.title || undefined });
      setResults(d.pages); setCheckedAt(d.checkedAt); setPhase("done");
      track("audit_pages", { pages: d.pages.length });
    } catch (e) { setError((e as Error).message); setPhase("ready"); }
  };

  const exportInput = () => ({
    site: home.host, auditedAt: checkedAt ?? r.fetchedAt, homeScore: r.score,
    homeChecks: r.checks.map((c) => ({ label: c.label, status: c.status, detail: c.detail })),
    pages: results ?? [],
  });
  const stamp = new Date(checkedAt ?? r.fetchedAt).toISOString().slice(0, 10);
  const base = `website-audit-${home.hostname.replace(/^www\./, "")}-${stamp}`;

  const counts = results ? results.flatMap((p) => p.ok ? p.checks : [{ status: "fail" }]).reduce((a, c) => ({ ...a, [c.status]: (a[c.status as "pass"] ?? 0) + 1 }), {} as Record<string, number>) : null;

  return (
    <section aria-labelledby={`${id}-h`} className="rounded-[24px] border border-border bg-card p-6 shadow-[var(--shadow-card)] md:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--emma-violet)]">Step 2 · Beyond the homepage</p>
      <h3 id={`${id}-h`} className="mt-2 font-display text-xl font-semibold tracking-tight md:text-2xl">Check your key pages</h3>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Visitors and Google land on your service, pricing and contact pages too. We'll find them from your homepage links, then check titles, descriptions, headings, indexing, mobile setup, images and text on up to {MAX_PAGES} pages. Free, no sign-up, and nothing is saved.</p>

      {phase === "idle" && (
        <button type="button" onClick={find} className="no-print mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--emma-violet)] px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
          Find my key pages
        </button>
      )}
      {phase === "finding" && <p role="status" className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Reading the links on {home.host}…</p>}

      {(phase === "ready" || phase === "checking") && (
        <div className="no-print mt-5">
          {candidates.length === 0 && <p className="text-sm text-muted-foreground">We couldn't find internal links on the homepage (some sites build their menu with scripts). Add pages yourself below.</p>}
          {candidates.length > 0 && (
            <fieldset disabled={phase === "checking"}>
              <legend className="text-sm font-semibold">Pages to check <span className="font-normal text-muted-foreground">({picked.length} of {MAX_PAGES} chosen)</span></legend>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {candidates.slice(0, 16).map((c) => {
                  const on = picked.includes(c.url);
                  return (
                    <li key={c.url}>
                      <label className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 text-sm ${on ? "border-[var(--emma-violet)] bg-[var(--emma-violet)]/5" : "border-border"}`}>
                        <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--emma-violet)]" checked={on} onChange={() => toggle(c.url)} disabled={!on && picked.length >= MAX_PAGES} />
                        <span className="min-w-0"><span className="block truncate font-medium">{c.label}</span><span className="block truncate text-xs text-muted-foreground">{c.path}</span></span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>
          )}
          <form className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start" onSubmit={(e) => { e.preventDefault(); addCustom(); }}>
            <div className="flex-1">
              <label htmlFor={`${id}-add`} className="text-sm font-semibold">Add a page</label>
              <input id={`${id}-add`} value={custom} onChange={(e) => { setCustom(e.target.value); setCustomError(null); }} placeholder="/contact" inputMode="url" autoComplete="off"
                aria-invalid={Boolean(customError)} aria-describedby={customError ? `${id}-adderr` : undefined} disabled={phase === "checking"}
                className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-[var(--emma-violet)]" />
              {customError && <p id={`${id}-adderr`} role="alert" className="mt-1 text-xs text-[#dc2626]">{customError}</p>}
            </div>
            <button type="submit" disabled={phase === "checking"} className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-border px-4 text-sm font-semibold sm:mt-6"><Plus className="h-4 w-4" aria-hidden /> Add</button>
          </form>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={check} disabled={phase === "checking" || picked.length === 0} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--emma-violet)] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
              {phase === "checking" ? <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Checking {picked.length} page{picked.length === 1 ? "" : "s"}…</> : `Check ${picked.length || ""} page${picked.length === 1 ? "" : "s"}`}
            </button>
            {picked.length > 0 && phase !== "checking" && <button type="button" onClick={() => setPicked([])} className="text-sm text-muted-foreground underline">Clear choices</button>}
          </div>
        </div>
      )}

      {error && <p role="alert" className="mt-4 rounded-xl border border-[#dc2626]/30 bg-[#dc2626]/5 px-4 py-3 text-sm">{error}</p>}

      {phase === "done" && results && (
        <div className="mt-6 space-y-4">
          <p role="status" className="text-sm text-muted-foreground">Checked {results.length} page{results.length === 1 ? "" : "s"}: {counts?.fail ?? 0} to fix, {counts?.warn ?? 0} to improve, {counts?.pass ?? 0} passed.</p>
          {results.map((p) => (
            <details key={p.url} className="group rounded-2xl border border-border p-4" open={!p.ok || p.checks.some((c) => c.status === "fail")}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <span className="min-w-0"><span className="block truncate font-semibold">{p.path}</span><span className="block truncate text-xs text-muted-foreground">{p.ok ? p.title || "(no title)" : p.error}</span></span>
                <span className="shrink-0 text-xs font-semibold">{p.ok ? `${p.checks.filter((c) => c.status === "fail").length} fix · ${p.checks.filter((c) => c.status === "warn").length} improve` : "Couldn't check"}</span>
              </summary>
              {p.ok && (
                <ul className="mt-3 space-y-2">
                  {p.checks.map((c, i) => { const I = ICON[c.status]; return (
                    <li key={c.id + i} className="flex gap-2 text-sm"><I className={`mt-0.5 h-4 w-4 shrink-0 ${TONE[c.status]}`} aria-hidden /><span><span className="sr-only">{c.status === "pass" ? "Passed: " : c.status === "warn" ? "Improve: " : "Fix: "}</span><span className="font-medium">{c.label}.</span> <span className="text-muted-foreground">{c.detail}</span></span></li>
                  ); })}
                </ul>
              )}
            </details>
          ))}
          <div className="no-print flex flex-wrap gap-3">
            <button type="button" onClick={() => download(`${base}.csv`, "text/csv;charset=utf-8", toCsv(exportInput()))} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-[var(--emma-violet)]"><FileSpreadsheet className="h-4 w-4" aria-hidden /> Fix list (CSV)</button>
            <button type="button" onClick={() => download(`${base}.md`, "text/markdown;charset=utf-8", toMarkdown(exportInput()))} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-[var(--emma-violet)]"><FileText className="h-4 w-4" aria-hidden /> Checklist (Markdown)</button>
            <button type="button" onClick={() => download(`${base}.json`, "application/json", JSON.stringify({ homepage: r, pages: results, checkedAt }, null, 2))} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:border-[var(--emma-violet)]"><FileDown className="h-4 w-4" aria-hidden /> Raw data (JSON)</button>
            <button type="button" onClick={() => { setPhase("ready"); setResults(null); }} className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-muted-foreground underline"><X className="h-4 w-4" aria-hidden /> Check other pages</button>
          </div>
          <p className="text-xs text-muted-foreground">Automated checks of each page's HTML. They don't replace a manual review and don't guarantee rankings.</p>
        </div>
      )}
    </section>
  );
}
