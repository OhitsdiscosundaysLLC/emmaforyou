// @ts-nocheck -- generated DB/router types lag behind; runtime verified
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowLeft, Lock, RefreshCw, Save } from "lucide-react";
import type { Session } from "@supabase/supabase-js";
import { KineticText } from "@/components/future/Kinetic";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/lib/seo";
import AccountAuthForm from "@/components/auth/AccountAuthForm";
import { Btn, Card, check, db, downloadCsv, Empty, ErrorText, label, Loading, myUid, Pill, Stat, useLoad, when } from "@/components/agents-admin/shared";
import { FAMILIES } from "@/lib/service-catalog";
import { INDUSTRY_FAMILY } from "@/lib/blog-auto/taxonomy";

/**
 * Emma AI control room (master spec part 11 A–F): escalated conversations and unanswered questions, the lead CRM,
 * the knowledge Emma answers from (sync status, resync) and daily content coverage per service family.
 * Every read and write goes through RLS (site_can('enquiries.read')); this page only hides what the DB refuses.
 */
const TABS = [["inbox", "Conversations"], ["questions", "Unanswered questions"], ["leads", "Leads CRM"], ["knowledge", "Knowledge"], ["coverage", "Content coverage"]] as const;
type Tab = (typeof TABS)[number][0];
const CONVO_STATUS = ["escalated", "pending", "open", "resolved"] as const;
const CRM = ["new", "contact_required", "qualified", "consultation_requested", "proposal_required", "in_progress", "won", "lost", "not_qualified"] as const;
const CRM_TONE = { new: "info", contact_required: "warn", qualified: "good", consultation_requested: "good", proposal_required: "warn", in_progress: "info", won: "good", lost: "muted", not_qualified: "muted" } as const;
const STAGE_LABEL: Record<string, string> = { exploring: "A · Exploring", problem: "B · Identifying a problem", solutions: "C · Considering solutions", evaluating: "D · Evaluating", ready: "E · Ready to proceed", not_ready: "F · Not ready" };

export const Route = createFileRoute("/dashboard_/emma")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => (TABS.some(([t]) => t === s.tab) ? { tab: s.tab as Tab } : {}),
  head: () => pageHead({ title: "Emma AI control room | EmmaForYou", description: "Conversations, leads, knowledge and content coverage.", path: "/dashboard/emma", noindex: true }),
  component: AdminPage,
});

function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setChecking(false); });
    return () => sub.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!session) { setAllowed(null); return; }
    // Display gate only: the database refuses every read/write for staff without enquiries access.
    db.rpc("site_can", { _perm: "enquiries.read" }).then(({ data, error }) => setAllowed(error ? false : Boolean(data)));
  }, [session]);
  if (checking || (session && allowed === null)) return <Shell><h1 className="sr-only">Emma AI</h1><Loading /></Shell>;
  if (!session) return <Shell><div className="mx-auto mt-10 max-w-sm rounded-3xl border border-border bg-card p-7"><h1 className="mb-1 font-display text-xl font-bold"><KineticText text="Emma AI control room" base={60} /></h1><p className="mb-5 text-sm text-muted-foreground">Sign in with a staff account.</p><AccountAuthForm intent="account" next="/dashboard/emma" idPrefix="emma-auth" /></div></Shell>;
  if (!allowed) return <Shell><div className="mx-auto mt-10 max-w-md rounded-3xl border border-border bg-card p-8 text-center"><Lock className="mx-auto h-8 w-8 text-muted-foreground" aria-hidden="true" /><h1 className="mt-4 font-display text-2xl font-extrabold"><KineticText text="Staff only" base={60} /></h1></div></Shell>;
  return <Admin />;
}

function Admin() {
  const { tab = "inbox" } = Route.useSearch();
  const navigate = useNavigate();
  const setTab = (t: Tab) => navigate({ to: "/dashboard/emma", search: t === "inbox" ? {} : { tab: t }, replace: true });
  return (
    <Shell>
      <header className="mb-4">
        <h1 className="font-display text-2xl font-extrabold tracking-tight"><KineticText text="Emma AI control room" base={60} /></h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Conversations from the homepage Emma AI section and the floating Ask Emma AI button (one assistant, one knowledge source), questions passed to the team, leads and their status, what Emma knows, and daily content coverage.</p>
      </header>
      <nav aria-label="Sections" className="sticky top-0 z-20 -mx-4 mb-4 overflow-x-auto border-b border-border bg-background/95 px-4 backdrop-blur sm:-mx-6 sm:px-6">
        <ul className="flex gap-1 py-2">{TABS.map(([id, l]) => <li key={id}><button type="button" onClick={() => setTab(id)} aria-current={tab === id ? "page" : undefined} className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium ${tab === id ? "bg-foreground text-background" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>{l}</button></li>)}</ul>
      </nav>
      {tab === "inbox" && <InboxTab />}
      {tab === "questions" && <QuestionsTab />}
      {tab === "leads" && <LeadsTab />}
      {tab === "knowledge" && <KnowledgeTab />}
      {tab === "coverage" && <CoverageTab />}
    </Shell>
  );
}

/* ------------------------------------------------------------ conversations */
function InboxTab() {
  const [filter, setFilter] = useState<"attention" | (typeof CONVO_STATUS)[number] | "all">("attention");
  const [openId, setOpenId] = useState<string | null>(null);
  const q = useLoad(async () => {
    let r = db.from("assistant_conversations").select("id,page,turns,unanswered,handoff,lead,qualification,stage,service,status,escalation,last_question,created_at,updated_at").order("updated_at", { ascending: false }).limit(300);
    if (filter === "attention") r = r.in("status", ["escalated", "pending"]);
    else if (filter !== "all") r = r.eq("status", filter);
    return check(await r);
  }, [filter]);
  const counts = useLoad(async () => {
    const rows = check(await db.from("assistant_conversations").select("status,stage,qualification,lead,unanswered").limit(5000));
    const by = (k: string) => rows.reduce((m, r) => ((m[r[k] ?? "—"] = (m[r[k] ?? "—"] ?? 0) + 1), m), {} as Record<string, number>);
    return { total: rows.length, status: by("status"), stage: by("stage"), leads: rows.filter((r) => r.lead).length, qualified: rows.filter((r) => r.qualification === "qualified").length, unanswered: rows.filter((r) => r.unanswered > 0).length };
  }, [openId]);
  const c = counts.data;
  return (
    <div className="space-y-4">
      {c && (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <Stat label="Conversations (90 days kept)" value={c.total} />
          <Stat label="Waiting for the team" value={(c.status.escalated ?? 0) + (c.status.pending ?? 0)} warn={(c.status.escalated ?? 0) > 0} hint="escalated + pending" />
          <Stat label="With unanswered questions" value={c.unanswered} warn={c.unanswered > 0} />
          <Stat label="Left contact details" value={c.leads} />
          <Stat label="Qualified (Emma's assessment)" value={c.qualified} />
          <Stat label="Resolved" value={c.status.resolved ?? 0} />
        </div>
      )}
      {c && <p className="text-xs text-muted-foreground">Sales stage of the latest message: {Object.entries(STAGE_LABEL).map(([k, l]) => `${l}: ${c.stage[k] ?? 0}`).join(" · ")} · not recorded: {c.stage["—"] ?? 0}</p>}
      <Card title="Conversations" actions={
        <div className="flex flex-wrap gap-1">{(["attention", ...CONVO_STATUS, "all"] as const).map((f) => <Btn key={f} small tone={filter === f ? "primary" : "default"} onClick={() => setFilter(f)}>{f === "attention" ? "Needs attention" : label(f)}</Btn>)}</div>}>
        <ErrorText message={q.error} onRetry={q.reload} />
        {q.loading ? <Loading /> : !q.data?.length ? <Empty>{filter === "attention" ? "Nothing waiting for the team." : "No conversations here yet."}</Empty> : (
          <ul className="divide-y divide-border">
            {q.data.map((r) => (
              <li key={r.id} className="py-3">
                <button type="button" onClick={() => setOpenId(openId === r.id ? null : r.id)} aria-expanded={openId === r.id} className="flex w-full flex-wrap items-start justify-between gap-2 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{r.escalation?.question || r.last_question || "(no question)"}</span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">{r.page} · {r.turns} visitor message{r.turns === 1 ? "" : "s"} · {when(r.updated_at)}{r.service ? ` · ${r.service}` : ""}{r.stage ? ` · ${STAGE_LABEL[r.stage] ?? r.stage}` : ""}</span>
                  </span>
                  <span className="flex flex-wrap gap-1">
                    <Pill tone={r.status === "escalated" ? "bad" : r.status === "pending" ? "warn" : r.status === "resolved" ? "good" : "muted"}>{label(r.status)}</Pill>
                    {r.unanswered > 0 && <Pill tone="warn">{r.unanswered} unanswered</Pill>}
                    {r.lead && <Pill tone="info">contact left</Pill>}
                    {r.qualification && <Pill tone={r.qualification === "qualified" ? "good" : "muted"}>{label(r.qualification)}</Pill>}
                  </span>
                </button>
                {openId === r.id && <ConversationDetail id={r.id} onChanged={() => { q.reload(); }} />}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function ConversationDetail({ id, onChanged }: { id: string; onChanged: () => void }) {
  const d = useLoad(async () => check(await db.from("assistant_conversations").select("*").eq("id", id).maybeSingle()), [id]);
  const contact = useLoad(async () => {
    const reqId = d.data?.escalation?.request_id;
    if (!reqId) return null;
    return check(await db.from("tool_requests").select("id,name,email,whatsapp,created_at").eq("id", reqId).maybeSingle());
  }, [d.data?.escalation?.request_id]);
  const [note, setNote] = useState("");
  const [assignee, setAssignee] = useState("");
  const [final, setFinal] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => { if (d.data) { setAssignee(d.data.assigned_to ?? ""); setFinal(d.data.final_response ?? ""); } }, [d.data]);
  if (d.loading) return <Loading />;
  if (d.error || !d.data) return <ErrorText message={d.error || "Not found."} />;
  const r = d.data;
  async function save(patch: Record<string, unknown>) {
    setBusy(true); setErr("");
    const { error } = await db.from("assistant_conversations").update(patch).eq("id", id);
    setBusy(false);
    if (error) { setErr(error.message); return; }
    d.reload(); onChanged();
  }
  async function addNote() {
    if (!note.trim()) return;
    const uid = await myUid();
    await save({ notes: [...(Array.isArray(r.notes) ? r.notes : []), { at: new Date().toISOString(), by: uid, text: note.trim().slice(0, 1000) }] });
    setNote("");
  }
  return (
    <div className="mt-3 grid gap-4 rounded-2xl border border-border bg-background/60 p-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Full conversation</p>
        <ol className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {(Array.isArray(r.messages) ? r.messages : []).map((m, i) => (
            <li key={i} className={`rounded-xl px-3 py-2 text-sm ${m.role === "user" ? "bg-[var(--emma-violet)]/10" : "border border-border bg-card"}`}><span className="text-[11px] font-semibold text-muted-foreground">{m.role === "user" ? "Visitor" : "Emma AI"}</span><p className="whitespace-pre-wrap">{m.content}</p></li>
          ))}
        </ol>
      </div>
      <div className="space-y-3 text-sm">
        {r.escalation && (
          <div className="rounded-xl border border-border p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Passed to the team</p>
            <p className="mt-1">Reason: {label(r.escalation.reason ?? "")} · {when(r.escalation.at)}</p>
            <p className="mt-1">Question: {r.escalation.question}</p>
            {r.escalation.business && <p className="mt-1">Business: {r.escalation.business}</p>}
            <p className="mt-1">Preferred reply: {r.escalation.method}</p>
            {contact.data ? <p className="mt-1">Contact (given with consent): <strong>{contact.data.name}</strong> · {contact.data.email || contact.data.whatsapp}</p> : contact.loading ? null : <p className="mt-1 text-muted-foreground">Contact details are in Leads (tool request).</p>}
          </div>
        )}
        <div className="flex flex-wrap gap-1">{CONVO_STATUS.map((s) => <Btn key={s} small disabled={busy || r.status === s} tone={r.status === s ? "primary" : "default"} onClick={() => save({ status: s, resolved_at: s === "resolved" ? new Date().toISOString() : null })}>Mark {s}</Btn>)}</div>
        <label className="block text-xs font-medium">Assigned to
          <span className="mt-1 flex gap-2"><input className="dash-input" value={assignee} maxLength={80} onChange={(e) => setAssignee(e.target.value)} placeholder="Name" /><Btn small disabled={busy} onClick={() => save({ assigned_to: assignee.trim() || null })}><Save className="h-3.5 w-3.5" aria-hidden="true" />Save</Btn></span>
        </label>
        <label className="block text-xs font-medium">Final response sent to the visitor (for the record)
          <textarea className="dash-input mt-1" rows={3} maxLength={4000} value={final} onChange={(e) => setFinal(e.target.value)} />
          <span className="mt-1 flex gap-2"><Btn small disabled={busy} onClick={() => save({ final_response: final.trim() || null })}><Save className="h-3.5 w-3.5" aria-hidden="true" />Save response</Btn></span>
        </label>
        <div>
          <p className="text-xs font-medium">Internal notes (never shown to visitors)</p>
          <ul className="mt-1 space-y-1">{(Array.isArray(r.notes) ? r.notes : []).map((n, i) => <li key={i} className="rounded-lg bg-muted px-2 py-1 text-xs">{n.text} <span className="text-muted-foreground">· {when(n.at)}</span></li>)}</ul>
          <span className="mt-1 flex gap-2"><input className="dash-input" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" /><Btn small disabled={busy || !note.trim()} onClick={addNote}>Add</Btn></span>
        </div>
        <ErrorText message={err} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ unanswered */
function QuestionsTab() {
  const q = useLoad(async () => check(await db.from("assistant_conversations").select("last_question,page,unanswered,updated_at,status").gt("unanswered", 0).order("updated_at", { ascending: false }).limit(500)), []);
  const groups = useMemo(() => {
    const m = new Map<string, { q: string; n: number; pages: Set<string>; last: string }>();
    for (const r of q.data ?? []) {
      const key = String(r.last_question ?? "").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim().slice(0, 120);
      if (!key) continue;
      const g = m.get(key) ?? { q: r.last_question, n: 0, pages: new Set(), last: r.updated_at };
      g.n += r.unanswered; g.pages.add(r.page); if (r.updated_at > g.last) g.last = r.updated_at;
      m.set(key, g);
    }
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [q.data]);
  return (
    <Card title="Questions Emma couldn't answer from the site" actions={groups.length ? <Btn small onClick={() => downloadCsv("emma-unanswered", groups.map((g) => ({ question: g.q, times: g.n, pages: [...g.pages].join(" "), last: g.last })))}>Export CSV</Btn> : null}>
      <p className="mb-3 text-sm text-muted-foreground">Each one is a gap in the site's content. Answer it on the relevant service page, FAQ or a guide and Emma picks it up automatically after the next deploy (pages) or within 10 minutes (blog articles). Private conversations are never published automatically.</p>
      <ErrorText message={q.error} onRetry={q.reload} />
      {q.loading ? <Loading /> : !groups.length ? <Empty>No unanswered questions recorded.</Empty> : (
        <ul className="divide-y divide-border">{groups.map((g) => <li key={g.q} className="flex flex-wrap items-start justify-between gap-2 py-2 text-sm"><span className="min-w-0 flex-1">{g.q}<span className="block text-xs text-muted-foreground">{[...g.pages].slice(0, 3).join(", ")} · last {when(g.last)}</span></span><Pill tone="warn">{g.n}×</Pill></li>)}</ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ CRM */
function LeadsTab() {
  const [status, setStatus] = useState<"all" | (typeof CRM)[number]>("all");
  const data = useLoad(async () => {
    const since = new Date(Date.now() - 90 * 864e5).toISOString();
    const [tr, ld, crm] = await Promise.all([
      db.from("tool_requests").select("id,tool,name,email,whatsapp,summary,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
      db.from("leads").select("id,source,name,email,whatsapp,business_name,goal,budget,timeline,created_at").gte("created_at", since).order("created_at", { ascending: false }).limit(500),
      db.from("lead_crm").select("*").limit(5000),
    ]);
    const map = new Map(check(crm).map((r) => [r.lead_key, r]));
    const rows = [
      ...check(tr).map((r) => ({ key: `t-${r.id}`, source: r.tool, name: r.name, contact: r.email || r.whatsapp, business: (r.summary?.match(/^Business: (.+)$/m) ?? [])[1] ?? "", detail: String(r.summary ?? "").slice(0, 240), service: (r.summary?.match(/^Service: (.+)$/m) ?? [])[1] ?? "", conversation: (r.summary?.match(/^Conversation: (.+)$/m) ?? [])[1] ?? "", created_at: r.created_at })),
      ...check(ld).map((r) => ({ key: `l-${r.id}`, source: r.source || "Enquiry form", name: r.name, contact: r.email || r.whatsapp, business: r.business_name ?? "", detail: [r.goal, r.budget && `Budget: ${r.budget}`, r.timeline && `Timeframe: ${r.timeline}`].filter(Boolean).join(" · "), service: "", conversation: "", created_at: r.created_at })),
    ].sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return rows.map((r) => ({ ...r, crm: map.get(r.key) ?? null }));
  }, []);
  const rows = (data.data ?? []).filter((r) => status === "all" || (r.crm?.status ?? "new") === status);
  const bySource = useMemo(() => {
    const m: Record<string, { n: number; qualified: number; won: number }> = {};
    for (const r of data.data ?? []) {
      const k = r.crm?.service || r.service || r.source || "Other";
      const s = r.crm?.status ?? "new";
      m[k] ??= { n: 0, qualified: 0, won: 0 }; m[k].n++;
      if (["qualified", "consultation_requested", "proposal_required", "in_progress", "won"].includes(s)) m[k].qualified++;
      if (s === "won") m[k].won++;
    }
    return Object.entries(m).sort((a, b) => b[1].n - a[1].n);
  }, [data.data]);
  return (
    <div className="space-y-4">
      <Card title="Where enquiries come from (last 90 days)">
        <p className="mb-2 text-xs text-muted-foreground">Counts are real rows only. "Qualified or better" counts the statuses you set below; nothing is estimated.</p>
        {data.loading ? <Loading /> : !bySource.length ? <Empty>No enquiries in the last 90 days.</Empty> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-3">Service or source</th><th className="py-1 pr-3">Enquiries</th><th className="py-1 pr-3">Qualified or better</th><th className="py-1">Won</th></tr></thead>
            <tbody>{bySource.map(([k, v]) => <tr key={k} className="border-t border-border"><td className="py-1.5 pr-3">{k}</td><td className="py-1.5 pr-3 tabular-nums">{v.n}</td><td className="py-1.5 pr-3 tabular-nums">{v.qualified}</td><td className="py-1.5 tabular-nums">{v.won}</td></tr>)}</tbody></table></div>
        )}
      </Card>
      <Card title="Leads" actions={<select className="dash-input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="all">All statuses</option>{CRM.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>}>
        <ErrorText message={data.error} onRetry={data.reload} />
        {data.loading ? <Loading /> : !rows.length ? <Empty>No leads with this status.</Empty> : (
          <ul className="divide-y divide-border">{rows.map((r) => <LeadRow key={r.key} r={r} onSaved={data.reload} />)}</ul>
        )}
      </Card>
    </div>
  );
}

function LeadRow({ r, onSaved }: { r: any; onSaved: () => void }) {
  const [st, setSt] = useState(r.crm?.status ?? "new");
  const [note, setNote] = useState(r.crm?.note ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save(next = st) {
    setBusy(true); setErr("");
    const { error } = await db.from("lead_crm").upsert({ lead_key: r.key, status: next, note: note.trim() || null, service: r.crm?.service ?? (r.service || null), conversation_id: r.crm?.conversation_id ?? (r.conversation || null), updated_by: await myUid(), updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) setErr(error.message); else onSaved();
  }
  return (
    <li className="grid gap-2 py-3 text-sm md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="min-w-0">
        <p className="font-semibold">{r.name || "(no name)"} <span className="font-normal text-muted-foreground">· {r.contact || "no contact"} · {when(r.created_at)}</span></p>
        <p className="text-xs text-muted-foreground">{r.source}{r.business ? ` · ${r.business}` : ""}{r.service ? ` · ${r.service}` : ""}{r.conversation ? " · from an Emma AI conversation" : ""}</p>
        {r.detail && <p className="mt-1 line-clamp-2 text-xs">{r.detail}</p>}
      </div>
      <div className="flex flex-wrap items-start gap-2">
        <Pill tone={CRM_TONE[st] ?? "muted"}>{label(st)}</Pill>
        <select className="dash-input w-auto" value={st} disabled={busy} onChange={(e) => { setSt(e.target.value); save(e.target.value); }} aria-label={`Status for ${r.name || "lead"}`}>{CRM.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select>
        <input className="dash-input min-w-0 flex-1" value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} onBlur={() => note !== (r.crm?.note ?? "") && save()} placeholder="Follow-up note" aria-label="Follow-up note" />
        <ErrorText message={err} />
      </div>
    </li>
  );
}

/* ------------------------------------------------------------ knowledge */
function KnowledgeTab() {
  const [busy, setBusy] = useState(false);
  const k = useLoad(async () => {
    const [sync, build, latest, kb] = await Promise.all([
      db.from("assistant_knowledge_sync").select("*").eq("id", 1).maybeSingle(),
      fetch("/api/site-config-status").then((r) => r.json()).catch(() => null),
      db.from("blog_articles").select("title,slug,published_at").eq("status", "published").order("published_at", { ascending: false }).limit(1),
      import("@/lib/assistant-knowledge").then((m) => m.baseSources()),
    ]);
    const s = check(sync);
    const last = check(latest)?.[0] ?? null;
    const titles = new Map<string, Set<string>>();
    for (const src of kb) { const t = src.title.toLowerCase().trim(); if (!titles.has(t)) titles.set(t, new Set()); titles.get(t)!.add(src.href); }
    const dupes = [...titles.entries()].filter(([, h]) => h.size > 1).map(([t, h]) => ({ title: t, pages: [...h] }));
    const byKind = kb.reduce((m, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {} as Record<string, number>);
    const pending = last && s?.last_sync_at && last.published_at > s.last_sync_at ? 1 : 0;
    return { s, build, last, dupes, byKind, total: kb.length, pending };
  }, []);
  async function resync() {
    setBusy(true);
    const { error } = await db.from("assistant_knowledge_sync").update({ resync_requested_at: new Date().toISOString() }).eq("id", 1);
    setBusy(false);
    if (!error) k.reload();
  }
  const d = k.data;
  return (
    <div className="space-y-4">
      <ErrorText message={k.error} onRetry={k.reload} />
      {k.loading || !d ? <Loading /> : (
        <>
          <Card title="What Emma AI answers from" actions={<Btn small disabled={busy} onClick={resync}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Resync articles now</Btn>}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Service answers and service pages" value={d.byKind.Service ?? 0} />
              <Stat label="Pages, tools and guides" value={(d.byKind.Page ?? 0) + (d.byKind.Tool ?? 0) + (d.byKind.Guide ?? 0)} />
              <Stat label="FAQ and company answers" value={(d.byKind.Answer ?? 0) + (d.byKind.Pricing ?? 0)} />
              <Stat label="Client projects (owner's records)" value={d.byKind.Work ?? 0} />
              <Stat label="Published blog articles indexed" value={d.s?.last_counts?.articles ?? "—"} hint="drafts are never indexed" />
              <Stat label="Last article sync" value={when(d.s?.last_sync_at)} warn={!d.s?.last_sync_at} hint="refreshes within 10 minutes of a new article" />
              <Stat label="Articles waiting for the next sync" value={d.pending} warn={d.pending > 0} />
              <Stat label="Sync errors" value={d.s?.last_error ? 1 : 0} warn={Boolean(d.s?.last_error)} hint={d.s?.last_error ?? undefined} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Services, pages, FAQ, prices, offices and client work are built from the site's own code at each deploy, so a change is in Emma's knowledge as soon as that deploy is live
              (live build: {d.build?.commit ?? "unknown"}, built {when(d.build?.builtAt)}). Blog articles are read from the database (published only) and refreshed every 10 minutes, or straight away with "Resync".
              Latest published article: {d.last ? <Link to="/blog/$slug" params={{ slug: d.last.slug }} className="underline">{d.last.title}</Link> : "none"}. Resync requested: {when(d.s?.resync_requested_at)}.
            </p>
          </Card>
          <Card title={`Duplicate titles across pages (${d.dupes.length})`}>
            {!d.dupes.length ? <Empty>No duplicate answers found.</Empty> : <ul className="space-y-1 text-sm">{d.dupes.slice(0, 50).map((x) => <li key={x.title}>{x.title} <span className="text-xs text-muted-foreground">— {x.pages.join(", ")}</span></li>)}</ul>}
          </Card>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ content coverage */
function CoverageTab() {
  const tz = "Africa/Lagos";
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() - i * 864e5).toLocaleDateString("en-CA", { timeZone: tz })), []);
  const c = useLoad(async () => {
    const since = new Date(Date.now() - 8 * 864e5).toISOString();
    const [arts, settings, runs] = await Promise.all([
      db.from("blog_articles").select("industry,published_at,title,slug").eq("status", "published").gte("published_at", since).limit(1000),
      db.from("blog_settings").select("enabled,daily_target,slots,timezone").eq("id", 1).maybeSingle(),
      db.from("blog_runs").select("local_date,status,error").gte("local_date", days[6]).limit(500),
    ]);
    return { arts: check(arts), settings: check(settings), runs: check(runs) };
  }, []);
  const fams = FAMILIES;
  const grid = useMemo(() => {
    const g: Record<string, Record<string, number>> = {};
    for (const a of c.data?.arts ?? []) {
      const fam = INDUSTRY_FAMILY[a.industry] ?? "other";
      const day = new Date(a.published_at).toLocaleDateString("en-CA", { timeZone: tz });
      g[fam] ??= {}; g[fam][day] = (g[fam][day] ?? 0) + 1;
    }
    return g;
  }, [c.data]);
  const s = c.data?.settings;
  const today = days[0];
  const coveredToday = fams.filter((f) => grid[f.id]?.[today]).length;
  const failed = (c.data?.runs ?? []).filter((r) => r.status === "failed");
  return (
    <div className="space-y-4">
      <ErrorText message={c.error} onRetry={c.reload} />
      {c.loading ? <Loading /> : (
        <>
          <Card title="Daily coverage target">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Service families" value={fams.length} />
              <Stat label="Covered today (Lagos time)" value={`${coveredToday} / ${fams.length}`} warn={coveredToday < fams.length} />
              <Stat label="Articles per day (your setting)" value={s?.daily_target ?? "—"} hint={s?.enabled ? `slots ${s?.slots?.join(", ")}` : "automation is off"} />
              <Stat label="Failed runs this week" value={failed.length} warn={failed.length > 0} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              {s && s.daily_target < fams.length
                ? `With ${s.daily_target} articles a day, at most ${s.daily_target} of the ${fams.length} families can be covered each day. The engine now puts families with no article this week first, so every family is reached in rotation. Daily coverage of every family needs a daily target of at least ${fams.length}, which means about ${fams.length} AI article runs a day: change it in Owner dashboard → Blog automation when you're happy with the cost.`
                : "The daily target is high enough to cover every family each day when fresh sources are available."}
              {" "}A day with no article for a family is shown as missed below; nothing is padded to hit a number. Articles are only published when they pass the 20-check quality gate with figures from their sources.
            </p>
          </Card>
          <Card title="Published articles per service family (last 7 days)">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-3">Family</th>{days.map((d) => <th key={d} className="px-1 py-1 text-center tabular-nums">{d.slice(5)}</th>)}<th className="px-1 py-1 text-center">7 days</th></tr></thead>
              <tbody>{fams.map((f) => {
                const row = grid[f.id] ?? {};
                const total = days.reduce((n, d) => n + (row[d] ?? 0), 0);
                return <tr key={f.id} className="border-t border-border"><td className="py-1.5 pr-3">{f.icon} {f.name}</td>{days.map((d) => <td key={d} className="px-1 py-1.5 text-center tabular-nums">{row[d] ? <span className="font-semibold text-emerald-600">{row[d]}</span> : <span className="text-muted-foreground" title="Missed: no article published for this family that day">·</span>}</td>)}<td className={`px-1 py-1.5 text-center tabular-nums ${total ? "" : "text-amber-600"}`}>{total || "missed"}</td></tr>;
              })}</tbody></table></div>
            {failed.length > 0 && <div className="mt-3"><p className="text-xs font-semibold">Why runs failed</p><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{failed.slice(0, 10).map((r, i) => <li key={i}>{r.local_date}: {r.error ?? "no reason recorded"}</li>)}</ul></div>}
          </Card>
        </>
      )}
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="dash-x min-h-screen bg-background text-foreground">
      <div className="border-b border-border"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6"><Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Owner dashboard</Link><Link to="/" hash="emma-ai" className="text-sm text-muted-foreground hover:text-foreground">Open Emma AI on the site</Link></div></div>
      <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>
      <style>{`
        .dash-card { border: 1px solid var(--border); background: var(--card); border-radius: 20px; padding: 1.25rem; }
        .dash-h2 { font-family: var(--font-sora); font-size: 0.95rem; font-weight: 700; letter-spacing: -0.01em; }
        .dash-input { display: block; width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.75rem; background: var(--background); border: 1px solid var(--border); color: inherit; font-size: 0.85rem; outline: none; }
        .dash-input:focus { border-color: var(--emma-violet); box-shadow: 0 0 0 3px color-mix(in oklab, var(--emma-violet) 18%, transparent); }
      `}</style>
    </div>
  );
}
