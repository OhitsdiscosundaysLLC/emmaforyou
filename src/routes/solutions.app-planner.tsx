import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Check, Copy, Download, RotateCcw } from "lucide-react";
import { HANDOFF_KEY, LEGACY_KEY, PLANNER_KEY, phaseOf, plannerMarkdown, prototypeBrief, readPlanner, sizeOf, type Phase, type PlannerState } from "@/lib/app-planner";
import ToolShell from "../components/tools/ToolShell";
import { LeadCapture } from "../components/tools/LeadCapture";
import { breadcrumbLd, pageHead } from "@/lib/seo";

const GROUPS: { name: string; items: string[] }[] = [
  { name: "Accounts and access", items: ["Registration, login and password recovery", "User profiles and preferences", "Roles and permissions", "Email or phone verification", "Admin approval where required", "Account security and session management"] },
  { name: "Core application", items: ["Main dashboard", "Create, view, edit and delete records", "Search, sorting and filtering", "Forms and validation", "File uploads and downloads", "Activity history and status tracking"] },
  { name: "Business operations", items: ["Notifications and reminders", "Tasks and workflow automation", "Reports and analytics", "Approvals and escalation rules", "Import and export", "Audit logs"] },
  { name: "Payments and monetisation", items: ["Payment gateway integration", "Invoices and receipts", "Subscriptions or one-time payments", "Refunds and cancellation handling", "Coupons, referrals or rewards", "Transaction and payout records"] },
  { name: "Integrations and AI", items: ["External API integrations", "Email, SMS or WhatsApp messaging", "Calendar synchronisation", "AI assistant or document processing", "Automation triggers and webhooks", "Error handling and integration monitoring"] },
  { name: "Production readiness", items: ["Responsive and accessible interface", "Data protection and authorisation tests", "Backups and recovery", "Performance and load testing", "Monitoring and error reporting", "Deployment, documentation and maintenance"] },
];
const ALL = GROUPS.flatMap((g) => g.items);
const ESSENTIAL = new Set(["Registration, login and password recovery", "Roles and permissions", "Main dashboard", "Create, view, edit and delete records", "Forms and validation", "Responsive and accessible interface", "Data protection and authorisation tests", "Backups and recovery", "Deployment, documentation and maintenance"]);
const PRESETS: Record<string, string[]> = {
  "Booking app": ["Registration, login and password recovery", "Main dashboard", "Forms and validation", "Notifications and reminders", "Payment gateway integration", "Calendar synchronisation", "Email, SMS or WhatsApp messaging", "Refunds and cancellation handling", "Reports and analytics"],
  "CRM": ["Registration, login and password recovery", "Roles and permissions", "Main dashboard", "Create, view, edit and delete records", "Search, sorting and filtering", "Activity history and status tracking", "Notifications and reminders", "Tasks and workflow automation", "Reports and analytics", "Import and export", "Email, SMS or WhatsApp messaging"],
  "Online store": ["Registration, login and password recovery", "Search, sorting and filtering", "Payment gateway integration", "Invoices and receipts", "Refunds and cancellation handling", "Coupons, referrals or rewards", "Notifications and reminders", "Reports and analytics"],
  "Client portal": ["Registration, login and password recovery", "Roles and permissions", "Main dashboard", "File uploads and downloads", "Activity history and status tracking", "Approvals and escalation rules", "Invoices and receipts", "Notifications and reminders"],
  "AI assistant": ["AI assistant or document processing", "Email, SMS or WhatsApp messaging", "External API integrations", "Audit logs", "Error handling and integration monitoring", "Reports and analytics"],
};

export const Route = createFileRoute("/solutions/app-planner")({
  component: Page,
  head: () =>
    pageHead({
      title: "App Feature Planner — Scope Your App in Minutes",
      description: "Free app feature planner: tick the 36 building blocks your app needs, see what's essential for a first version, copy the list and get a quote.",
      path: "/solutions/app-planner",
      jsonLd: [breadcrumbLd([{ name: "Home", path: "/" }, { name: "Solutions", path: "/solutions" }, { name: "App feature planner", path: "/solutions/app-planner" }])],
    }),
});

function Page() {
  const [st, setSt] = useState<PlannerState>({ sel: [], phase: {}, idea: "" });
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const [ready, setReady] = useState(false);
  useEffect(() => { try { setSt(readPlanner(localStorage.getItem(PLANNER_KEY), localStorage.getItem(LEGACY_KEY), ALL)); } catch { /* storage blocked */ } setReady(true); }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(PLANNER_KEY, JSON.stringify(st)); localStorage.removeItem(LEGACY_KEY); } catch { /* storage blocked */ } }, [st, ready]);

  const sel = st.sel;
  const toggle = (i: string) => setSt((s) => ({ ...s, sel: s.sel.includes(i) ? s.sel.filter((x) => x !== i) : [...s.sel, i] }));
  const setPhase = (i: string, p: Phase) => setSt((s) => ({ ...s, phase: { ...s.phase, [i]: p } }));
  const v1 = sel.filter((i) => phaseOf(st, i, ESSENTIAL) === "v1");
  const later = sel.filter((i) => phaseOf(st, i, ESSENTIAL) === "later");
  const text = useMemo(() => plannerMarkdown(st, GROUPS, ESSENTIAL), [st]);
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied("ok"); } catch { setCopied("fail"); } setTimeout(() => setCopied(""), 2500); };
  const download = () => {
    const href = URL.createObjectURL(new Blob([text], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href, download: "app-feature-plan.md" });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 2000);
  };
  const toPrototype = () => {
    // Handed over in this tab only (sessionStorage), so the idea never appears in a URL or in analytics.
    try { sessionStorage.setItem(HANDOFF_KEY, JSON.stringify({ kind: "app", idea: prototypeBrief(st, ESSENTIAL) })); } catch { /* storage blocked */ }
    window.location.assign("/#prototype");
  };

  return (
    <ToolShell eyebrow="Free tool · Solutions" title="App feature planner" intro="Not sure what your app needs? Tick the building blocks, or start from a common app type. Choose what belongs in version 1, then copy or download the plan, turn it into a clickable prototype, or send it to us for a quote." width="max-w-6xl"
      answers={[
        { q: "Does every app need all 36 features?", a: "No. Start with the core problem your users have, build the minimum viable product (MVP) first, and add advanced features once you see how people use it." },
        { q: "What does 'essential' mean here?", a: "Features most apps need from day one for security, usability and reliability: logins, permissions, the main records, validation, responsive design, data protection tests, backups and deployment. They start in version 1; you can move any feature." },
        { q: "Is my selection saved?", a: "Only in this browser, so you can come back to it. Nothing is sent unless you submit the form." },
      ]}>
      <h2 className="sr-only">Choose your features</h2>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          <div>
            <label htmlFor="app-idea" className="text-sm font-semibold">What is the app for? <span className="font-normal text-muted-foreground">(optional, stays in this browser)</span></label>
            <textarea id="app-idea" value={st.idea} maxLength={600} rows={2} onChange={(e) => setSt((s) => ({ ...s, idea: e.target.value }))} placeholder="e.g. Clients book and pay for salon appointments; staff see their day" className="input mt-1 w-full" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-muted-foreground">Start from:</span>
            {Object.keys(PRESETS).map((p) => <button key={p} type="button" onClick={() => setSt((s) => ({ ...s, sel: [...new Set([...PRESETS[p], ...ESSENTIAL])] }))} className="rounded-full border border-border px-3 py-1.5 text-sm hover:border-[var(--emma-violet)]">{p}</button>)}
            <button type="button" onClick={() => setSt({ sel: [], phase: {}, idea: "" })} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold hover:border-[var(--emma-violet)]"><RotateCcw className="h-4 w-4" aria-hidden="true" />Reset</button>
          </div>
          {GROUPS.map((g) => (
            <fieldset key={g.name} className="rounded-[20px] border border-border bg-card p-5">
              <legend className="px-1 font-display text-lg font-semibold">{g.name} <span className="text-sm font-normal text-muted-foreground">({g.items.filter((i) => sel.includes(i)).length}/{g.items.length})</span></legend>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">{g.items.map((i) => {
                const on = sel.includes(i); const ph = phaseOf(st, i, ESSENTIAL);
                return (
                <li key={i} className={`rounded-xl border p-3 text-sm transition ${on ? "border-[var(--emma-violet)] bg-[color-mix(in_srgb,var(--emma-violet)_6%,transparent)]" : "border-border hover:border-[var(--emma-violet)]"}`}>
                  <label className="flex cursor-pointer items-start gap-2.5">
                    <input type="checkbox" checked={on} onChange={() => toggle(i)} className="mt-0.5 h-4 w-4 accent-[var(--emma-violet)]" />
                    <span>{i}{ESSENTIAL.has(i) && <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[11px] font-semibold text-foreground">Essential</span>}</span>
                  </label>
                  {on && (
                    <div className="mt-2 flex gap-1 pl-6" role="group" aria-label={`When to build: ${i}`}>
                      {(["v1", "later"] as const).map((p) => <button key={p} type="button" aria-pressed={ph === p} onClick={() => setPhase(i, p)} className={`min-h-8 rounded-full px-2.5 text-xs font-semibold ${ph === p ? "bg-foreground text-background" : "border border-border text-muted-foreground"}`}>{p === "v1" ? "Version 1" : "Later"}</button>)}
                    </div>
                  )}
                </li>);
              })}</ul>
            </fieldset>
          ))}
        </div>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label="Your plan">
          <div className="rounded-[20px] border border-border bg-card p-5">
            <div aria-live="polite">
              <p className="text-sm text-muted-foreground">Selected</p>
              <p className="font-display text-4xl font-semibold">{sel.length}<span className="text-lg text-muted-foreground"> / {ALL.length}</span></p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true"><div className="h-full bg-[var(--emma-violet)] transition-all" style={{ width: `${(sel.length / ALL.length) * 100}%` }} /></div>
              <p className="mt-3 text-sm">First version size: <strong>{sizeOf(v1.length)}</strong></p>
              <p className="mt-1 text-xs text-muted-foreground">{v1.length} in version 1 · {later.length} later</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={!sel.length} onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold disabled:opacity-40">{copied === "ok" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}{copied === "ok" ? "Copied" : "Copy plan"}</button>
              <button type="button" disabled={!sel.length} onClick={download} className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-sm font-semibold disabled:opacity-40"><Download className="h-4 w-4" aria-hidden="true" />Download (.md)</button>
              <Link to="/proposal" className="btn-primary-gradient rounded-full px-3 py-1.5 text-sm font-semibold text-white">Get a proposal</Link>
            </div>
            {copied === "fail" && <p role="alert" className="mt-2 text-xs text-red-700 dark:text-red-300">Your browser blocked copying. Use Download instead.</p>}
            <span role="status" className="sr-only">{copied === "ok" ? "Plan copied" : ""}</span>
            <button type="button" disabled={!v1.length} onClick={toPrototype} className="mt-3 w-full rounded-full border border-[var(--emma-violet)] px-3 py-2 text-sm font-semibold disabled:opacity-40">Build a clickable prototype of version 1</button>
            <p className="mt-1 text-[11px] text-muted-foreground">Opens the free prototype builder with your idea and version-1 features filled in. Nothing is published unless you tick the box there.</p>
          </div>
          {sel.length > 0 && <LeadCapture tool="App planner" compact title="Send this plan for a quote" lead="We'll reply with a scope, timeline and price for your first version." button="Send my plan" summary={text} />}
          <p className="text-xs text-muted-foreground">See working examples on the <Link to="/solutions/$category" params={{ category: "business-apps" }} className="font-semibold text-foreground underline">business apps</Link> and <Link to="/solutions/$category" params={{ category: "mobile-desktop" }} className="font-semibold text-foreground underline">mobile apps</Link> pages.</p>
        </aside>
      </div>
    </ToolShell>
  );
}
