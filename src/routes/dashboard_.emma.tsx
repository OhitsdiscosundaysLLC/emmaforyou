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
import { contentFamilies, familyForIndustry } from "@/lib/content-families";

/**
 * Emma AI control room (master spec part 11 A–F): escalated conversations and unanswered questions, the lead CRM,
 * the knowledge Emma answers from (sync status, resync) and daily content coverage per service family.
 * Every read and write goes through RLS (site_can('enquiries.read')); this page only hides what the DB refuses.
 */
const TABS = [["inbox", "Conversations"], ["questions", "Unanswered questions"], ["leads", "Leads CRM"], ["knowledge", "Knowledge"], ["resources", "Resources"], ["coverage", "Content coverage"], ["record", "Content record"], ["seo", "SEO monitor"]] as const;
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
      {tab === "resources" && <ResourcesTab />}
      {tab === "coverage" && <CoverageTab />}
      {tab === "record" && <RecordTab />}
      {tab === "seo" && <SeoMonitorTab />}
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
      <p className="mb-3 text-sm text-muted-foreground">Each one is a gap in the site's content. Answer it with a business fact or a resource (Knowledge and Resources tabs) and Emma uses it within a minute, or add it to the relevant service page or FAQ. Private conversations are never published automatically.</p>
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
  const [msg, setMsg] = useState("");
  const k = useLoad(async () => {
    const [docs, queue, log, sync, build, kb] = await Promise.all([
      db.from("knowledge_documents").select("source_type,status,version,href,title,indexed_at").limit(5000),
      db.from("knowledge_sync_queue").select("id,source_type,source_id,status,attempts,error,enqueued_at,next_attempt_at").neq("status", "done").order("enqueued_at", { ascending: false }).limit(200),
      db.from("knowledge_sync_log").select("at,source_type,source_id,action,version,detail").order("at", { ascending: false }).limit(25),
      db.from("assistant_knowledge_sync").select("*").eq("id", 1).maybeSingle(),
      fetch("/api/site-config-status").then((r) => r.json()).catch(() => null),
      import("@/lib/assistant-knowledge").then((m) => m.baseSources()),
    ]);
    const d = check(docs);
    const current = d.filter((x) => x.status === "current");
    const by = (t: string) => current.filter((x) => x.source_type === t).length;
    const titles = new Map<string, Set<string>>();
    for (const src of [...kb, ...current.map((x) => ({ title: x.title, href: x.href }))]) { const t = src.title.toLowerCase().trim(); if (!titles.has(t)) titles.set(t, new Set()); titles.get(t)!.add(src.href); }
    const dupes = [...titles.entries()].filter(([, h]) => h.size > 1).map(([t, h]) => ({ title: t, pages: [...h] }));
    const byKind = kb.reduce((m, x) => ((m[x.kind] = (m[x.kind] ?? 0) + 1), m), {} as Record<string, number>);
    return { q: check(queue), log: check(log), s: check(sync), build, byKind, codeTotal: kb.length, live: current.length, superseded: d.filter((x) => x.status === "superseded").length, archived: d.filter((x) => x.status === "archived").length, blog: by("blog"), kbDb: by("kb"), res: by("resource"), facts: by("fact"), settings: by("setting"), dupes };
  }, []);
  async function resyncAll() {
    setBusy(true); setMsg("");
    const { data, error } = await db.rpc("knowledge_sync_enqueue_all");
    setBusy(false);
    setMsg(error ? error.message : `${data} sources queued. They are processed within a minute.`);
    k.reload();
  }
  const d = k.data;
  const pending = d?.q.filter((x) => x.status === "pending") ?? [];
  const failed = d?.q.filter((x) => x.status === "failed") ?? [];
  const stale = pending.filter((x) => Date.now() - Date.parse(x.enqueued_at) > 5 * 60_000);
  return (
    <div className="space-y-4">
      <ErrorText message={k.error} onRetry={k.reload} />
      {k.loading || !d ? <Loading /> : (
        <>
          <Card title="What Emma AI answers from" actions={<div className="flex gap-2"><Btn small onClick={k.reload}>Refresh</Btn><Btn small disabled={busy} onClick={resyncAll}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Resync everything</Btn></div>}>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Live documents (database)" value={d.live} hint={`${d.blog} blog · ${d.kbDb} guides · ${d.res} resources · ${d.facts} facts · ${d.settings} control-room changes`} />
              <Stat label="Built-in pages and answers" value={d.codeTotal} hint={`${d.byKind.Service ?? 0} service · ${(d.byKind.Page ?? 0) + (d.byKind.Tool ?? 0)} pages/tools · ${d.byKind.Guide ?? 0} guides · ${(d.byKind.Answer ?? 0) + (d.byKind.Pricing ?? 0)} FAQ/prices`} />
              <Stat label="Last sync" value={when(d.s?.last_sync_at)} warn={!d.s?.last_sync_at} hint="checked every minute" />
              <Stat label="Pending changes" value={pending.length} warn={stale.length > 0} hint={stale.length ? `${stale.length} waiting over 5 minutes` : "processed within a minute"} />
              <Stat label="Failed (after 5 tries)" value={failed.length} warn={failed.length > 0} />
              <Stat label="Replaced versions kept" value={d.superseded} hint="old versions are never answered from" />
              <Stat label="Archived (unpublished/deleted)" value={d.archived} />
              <Stat label="Duplicate titles" value={d.dupes.length} warn={d.dupes.length > 0} />
            </div>
            {msg && <p className="mt-2 text-sm">{msg}</p>}
            <p className="mt-3 text-xs text-muted-foreground">
              Database content syncs automatically: publishing, editing, unpublishing or deleting a blog article, knowledge-base guide, resource or business fact below, or changing a service's name, summary or visibility in the control room, queues it; within a minute the published version is indexed and the old one replaced. Drafts, private data and conversations are never indexed.
              Content written in the site's code (service pages, FAQ, plans, guides) changes only by a deploy, and Emma uses the same code, so she always matches what's published (live build {d.build?.commit ?? "unknown"}, {when(d.build?.builtAt)}).
            </p>
          </Card>
          {failed.length > 0 && (
            <Card title="Failed updates">
              <ul className="space-y-1 text-sm">{failed.map((x) => <li key={x.id}>{x.source_type} {x.source_id}: <span className="text-red-600">{x.error}</span> ({x.attempts} tries)</li>)}</ul>
            </Card>
          )}
          <FactsCard onChanged={k.reload} />
          <Card title="Sync log (latest 25)">
            {!d.log.length ? <Empty>No sync activity yet.</Empty> : (
              <ul className="divide-y divide-border text-sm">{d.log.map((l, i) => <li key={i} className="flex flex-wrap justify-between gap-2 py-1.5"><span><Pill tone={l.action === "failed" ? "bad" : l.action === "retry" ? "warn" : l.action === "archived" ? "muted" : "good"}>{l.action}</Pill> {l.source_type} · {l.detail ?? l.source_id}{l.version ? ` · v${l.version}` : ""}</span><span className="text-xs text-muted-foreground">{when(l.at)}</span></li>)}</ul>
            )}
          </Card>
          {d.dupes.length > 0 && <Card title="Duplicate titles across pages"><ul className="space-y-1 text-sm">{d.dupes.slice(0, 40).map((x) => <li key={x.title}>{x.title} <span className="text-xs text-muted-foreground">— {x.pages.join(", ")}</span></li>)}</ul></Card>}
        </>
      )}
    </div>
  );
}

const FACT_KINDS = ["business", "contact", "pricing", "policy", "service", "faq", "page"] as const;
/** Owner-written facts for Emma (prices, policies, contact, business details): published facts reach Emma within a minute. */
/** Every unpublish/archive records why (content record). Cancel = do nothing. */
function askReason(action: string): string | null {
  const r = window.prompt(`Why are you setting this to "${action}"? (recorded in the content record)`, "");
  if (r === null) return null;
  return r.trim().slice(0, 500) || `${action[0].toUpperCase()}${action.slice(1)} from the Emma control room (no reason given)`;
}

function FactsCard({ onChanged }: { onChanged: () => void }) {
  const f = useLoad(async () => check(await db.from("knowledge_facts").select("*").order("updated_at", { ascending: false }).limit(200)), []);
  const [draft, setDraft] = useState({ id: "", kind: "business", title: "", body: "", href: "/contact" });
  const [err, setErr] = useState("");
  async function save(status?: string) {
    setErr("");
    const row = { kind: draft.kind, title: draft.title.trim(), body: draft.body.trim(), href: draft.href.trim() || "/contact", updated_by: await myUid(), updated_at: new Date().toISOString(), change_reason: draft.id ? "Edited in the Emma control room" : "Added in the Emma control room", ...(status ? { status } : {}) };
    const r = draft.id ? await db.from("knowledge_facts").update(row).eq("id", draft.id) : await db.from("knowledge_facts").insert({ ...row, status: status ?? "draft" });
    if (r.error) { setErr(r.error.message); return; }
    setDraft({ id: "", kind: "business", title: "", body: "", href: "/contact" }); f.reload(); onChanged();
  }
  async function setStatus(id: string, status: string) {
    const reason = status === "published" ? "Published from the Emma control room" : askReason(status);
    if (reason === null) return;
    const r = await db.from("knowledge_facts").update({ status, change_reason: reason, updated_at: new Date().toISOString() }).eq("id", id); if (r.error) setErr(r.error.message); f.reload(); onChanged();
  }
  return (
    <Card title="Business facts for Emma (no deploy needed)">
      <p className="mb-3 text-xs text-muted-foreground">Use these for things that change: a new price, an offer, holiday hours, a policy, a new contact detail. Emma answers from published facts within a minute, and stops using a fact as soon as you unpublish or archive it. Visitors can see anything Emma says, so only publish what may be public, and keep the website pages consistent.</p>
      <div className="grid gap-2 md:grid-cols-[10rem_1fr_12rem]">
        <select className="dash-input" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })} aria-label="Fact type">{FACT_KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select>
        <input className="dash-input" placeholder="Title, e.g. Holiday opening hours" value={draft.title} maxLength={200} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Title" />
        <input className="dash-input" placeholder="/contact" value={draft.href} maxLength={120} onChange={(e) => setDraft({ ...draft, href: e.target.value })} aria-label="Page to link" />
      </div>
      <textarea className="dash-input mt-2" rows={3} maxLength={4000} placeholder="The fact, exactly as Emma may say it" value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} aria-label="Fact" />
      <div className="mt-2 flex flex-wrap gap-2"><Btn small disabled={!draft.title.trim() || draft.body.trim().length < 5} onClick={() => save()}>Save draft</Btn><Btn small tone="primary" disabled={!draft.title.trim() || draft.body.trim().length < 5} onClick={() => save("published")}>Save and publish</Btn>{draft.id && <Btn small onClick={() => setDraft({ id: "", kind: "business", title: "", body: "", href: "/contact" })}>Cancel edit</Btn>}</div>
      <ErrorText message={err || f.error} />
      {f.data && f.data.length > 0 && (
        <ul className="mt-3 divide-y divide-border text-sm">{f.data.map((x) => (
          <li key={x.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
            <span className="min-w-0 flex-1"><Pill tone={x.status === "published" ? "good" : x.status === "archived" ? "muted" : "info"}>{x.status}</Pill> <strong>{x.title}</strong> <span className="text-xs text-muted-foreground">({label(x.kind)} · {x.href} · {when(x.updated_at)})</span><span className="block text-xs text-muted-foreground">{x.body}</span></span>
            <span className="flex gap-1"><Btn small onClick={() => setDraft({ id: x.id, kind: x.kind, title: x.title, body: x.body, href: x.href })}>Edit</Btn>{x.status !== "published" ? <Btn small onClick={() => setStatus(x.id, "published")}>Publish</Btn> : <Btn small onClick={() => setStatus(x.id, "draft")}>Unpublish</Btn>}{x.status !== "archived" && <Btn small onClick={() => setStatus(x.id, "archived")}>Archive</Btn>}</span>
          </li>
        ))}</ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ resources */
const RES_KINDS = ["guide", "template", "checklist", "download", "educational", "tool"] as const;
const emptyRes = { id: "", slug: "", title: "", summary: "", kind: "guide", category: "", tags: "", service_href: "", body_md: "", file_url: "", file_label: "" };
function ResourcesTab() {
  const r = useLoad(async () => check(await db.from("resources").select("id,slug,title,summary,kind,category,tags,family,service_href,body_md,file_url,file_label,origin,status,published_at,updated_at").order("updated_at", { ascending: false }).limit(500)), []);
  const fams = contentFamilies();
  const [f, setF] = useState(emptyRes);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const slugify = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
  async function save(status?: string) {
    setErr(""); setBusy(true);
    try {
      const fileUrl = f.file_url.trim();
      // Never offer a download that doesn't exist: the file must answer 200 before it can be saved.
      if (fileUrl) { const head = await fetch(fileUrl, { method: "HEAD" }).catch(() => null); if (!head || !head.ok) throw new Error("That file URL doesn't open (it must be a public file in this project's storage)."); }
      const { sectionsFromMarkdown } = await import("@/lib/blog-auto/coverage");
      const fam = fams.find((x) => x.name === f.category);
      const row = {
        slug: f.slug.trim() || slugify(f.title), title: f.title.trim(), summary: f.summary.trim(), kind: f.kind, category: f.category.trim() || "General",
        tags: f.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 12), family: fam?.id ?? null, service_href: f.service_href.trim() || fam?.href || null,
        body_md: f.body_md, sections: sectionsFromMarkdown(f.body_md), file_url: fileUrl || null, file_label: f.file_label.trim() || null, updated_at: new Date().toISOString(), change_reason: f.id ? "Edited in the Emma control room" : "Added in the Emma control room",
        ...(status ? { status, ...(status === "published" ? { published_at: new Date().toISOString() } : {}) } : {}),
      };
      const res = f.id ? await db.from("resources").update(row).eq("id", f.id) : await db.from("resources").insert({ ...row, origin: "owner", status: status ?? "draft" });
      if (res.error) throw new Error(res.error.message);
      setF(emptyRes); r.reload();
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }
  async function setStatus(id: string, status: string) {
    const reason = status === "published" ? "Published from the Emma control room" : askReason(status);
    if (reason === null) return;
    const res = await db.from("resources").update({ status, change_reason: reason, updated_at: new Date().toISOString(), ...(status === "published" ? { published_at: new Date().toISOString() } : {}) }).eq("id", id);
    if (res.error) setErr(res.error.message); r.reload();
  }
  const ok = f.title.trim().length >= 5 && f.summary.trim().length >= 20;
  return (
    <div className="space-y-4">
      <Card title={f.id ? "Edit resource" : "New resource"}>
        <p className="mb-3 text-xs text-muted-foreground">Resources appear in the library at /free-resources with search, topics and tags, and Emma can recommend them within a minute of publishing. Write checklists as "## Section" headings with "- " items; they become tickable lists. A download button appears only if you add a real public file.</p>
        <div className="grid gap-2 md:grid-cols-2">
          <input className="dash-input" placeholder="Title" value={f.title} maxLength={160} onChange={(e) => setF({ ...f, title: e.target.value })} aria-label="Title" />
          <input className="dash-input" placeholder="URL slug (optional)" value={f.slug} maxLength={90} onChange={(e) => setF({ ...f, slug: slugify(e.target.value) })} aria-label="Slug" />
          <select className="dash-input" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} aria-label="Type">{RES_KINDS.map((k) => <option key={k} value={k}>{label(k)}</option>)}</select>
          <select className="dash-input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} aria-label="Service family"><option value="">Topic / service family…</option>{fams.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}<option value="General">General</option></select>
          <input className="dash-input" placeholder="Tags, comma separated" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} aria-label="Tags" />
          <input className="dash-input" placeholder="Related service page, e.g. /services/website-design" value={f.service_href} onChange={(e) => setF({ ...f, service_href: e.target.value })} aria-label="Related service" />
          <input className="dash-input" placeholder="File URL (optional, public storage only)" value={f.file_url} onChange={(e) => setF({ ...f, file_url: e.target.value })} aria-label="File URL" />
          <input className="dash-input" placeholder="Download button label (optional)" value={f.file_label} maxLength={60} onChange={(e) => setF({ ...f, file_label: e.target.value })} aria-label="Download label" />
        </div>
        <textarea className="dash-input mt-2" rows={2} maxLength={400} placeholder="Summary (20–400 characters)" value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} aria-label="Summary" />
        <textarea className="dash-input mt-2 font-mono" rows={10} maxLength={60000} placeholder={"Body (markdown)\n\n## Section\n- Item\n- Item"} value={f.body_md} onChange={(e) => setF({ ...f, body_md: e.target.value })} aria-label="Body" />
        <div className="mt-2 flex flex-wrap gap-2"><Btn small disabled={!ok || busy} onClick={() => save()}>Save draft</Btn><Btn small tone="primary" disabled={!ok || busy} onClick={() => save("published")}>Save and publish</Btn>{f.id && <Btn small onClick={() => setF(emptyRes)}>Cancel edit</Btn>}</div>
        <ErrorText message={err} />
      </Card>
      <Card title={`Resources (${r.data?.length ?? 0})`}>
        <ErrorText message={r.error} onRetry={r.reload} />
        {r.loading ? <Loading /> : !r.data?.length ? <Empty>No database resources yet. The six built-in toolkits are always listed.</Empty> : (
          <ul className="divide-y divide-border text-sm">{r.data.map((x) => (
            <li key={x.id} className="flex flex-wrap items-start justify-between gap-2 py-2">
              <span className="min-w-0 flex-1"><Pill tone={x.status === "published" ? "good" : x.status === "archived" ? "muted" : "info"}>{x.status}</Pill> <strong>{x.title}</strong> <span className="text-xs text-muted-foreground">({label(x.kind)} · {x.category} · {x.origin === "engine" ? "content engine" : "you"} · {when(x.updated_at)})</span>
                {x.status === "published" && <a href={`/free-resources/${x.slug}`} target="_blank" rel="noreferrer" className="ml-1 text-xs underline">view</a>}</span>
              <span className="flex gap-1"><Btn small onClick={() => setF({ id: x.id, slug: x.slug, title: x.title, summary: x.summary, kind: x.kind, category: x.category, tags: (x.tags ?? []).join(", "), service_href: x.service_href ?? "", body_md: x.body_md ?? "", file_url: x.file_url ?? "", file_label: x.file_label ?? "" })}>Edit</Btn>
                {x.status !== "published" ? <Btn small onClick={() => setStatus(x.id, "published")}>Publish</Btn> : <Btn small onClick={() => setStatus(x.id, "draft")}>Unpublish</Btn>}{x.status !== "archived" && <Btn small onClick={() => setStatus(x.id, "archived")}>Archive</Btn>}</span>
            </li>
          ))}</ul>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------ content coverage */
function CoverageTab() {
  const tz = "Africa/Lagos";
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(Date.now() - i * 864e5).toLocaleDateString("en-CA", { timeZone: tz })), []);
  const fams = contentFamilies();
  const c = useLoad(async () => {
    const since = new Date(Date.now() - 8 * 864e5).toISOString();
    const month = days[0].slice(0, 7);
    const [arts, kb, res, settings, runs, monthRuns] = await Promise.all([
      db.from("blog_articles").select("industry,family,title,published_at").eq("status", "published").gte("published_at", since).limit(2000),
      db.from("knowledge_articles").select("family,created_at").eq("published", true).gte("created_at", since).limit(2000),
      db.from("resources").select("family,published_at").eq("status", "published").gte("published_at", since).limit(2000),
      db.from("blog_settings").select("*").eq("id", 1).maybeSingle(),
      db.from("blog_runs").select("local_date,status,error,family,destination,ai_calls,input_tokens,output_tokens,model,cost_usd").gte("local_date", days[6]).order("local_date", { ascending: false }).limit(1000),
      db.from("blog_runs").select("local_date,status,cost_usd,ai_calls").gte("local_date", `${month}-01`).limit(5000),
    ]);
    return { arts: check(arts), kb: check(kb), res: check(res), settings: check(settings), runs: check(runs), monthRuns: check(monthRuns) };
  }, []);
  const grid = useMemo(() => {
    const g: Record<string, Record<string, number>> = {};
    const add = (fam: string | null | undefined, at: string) => { if (!fam || !at) return; const day = new Date(at).toLocaleDateString("en-CA", { timeZone: tz }); g[fam] ??= {}; g[fam][day] = (g[fam][day] ?? 0) + 1; };
    for (const a of c.data?.arts ?? []) add(a.family ?? familyForIndustry(a.industry, a.title), a.published_at);
    for (const a of c.data?.kb ?? []) add(a.family, a.created_at);
    for (const a of c.data?.res ?? []) add(a.family, a.published_at);
    return g;
  }, [c.data]);
  const s = c.data?.settings;
  const [form, setForm] = useState<Record<string, string | boolean> | null>(null);
  useEffect(() => { if (s) setForm({ coverage_mode: Boolean(s.coverage_mode), daily_target: String(s.daily_target), max_monthly_cost_usd: String(s.max_monthly_cost_usd ?? "0.50"), window_start: s.window_start ?? "06:00", window_end: s.window_end ?? "21:00", price_in_per_m: String(s.price_in_per_m ?? "0.10"), price_out_per_m: String(s.price_out_per_m ?? "0.50"), enabled: Boolean(s.enabled) }); }, [s]);
  const [saveMsg, setSaveMsg] = useState("");
  async function saveSettings() {
    if (!form) return;
    setSaveMsg("");
    const patch = { enabled: Boolean(form.enabled), coverage_mode: Boolean(form.coverage_mode), daily_target: Math.max(0, Math.min(60, Math.round(Number(form.daily_target) || 0))), max_monthly_cost_usd: Math.max(0, Number(form.max_monthly_cost_usd) || 0), window_start: String(form.window_start), window_end: String(form.window_end), price_in_per_m: Math.max(0, Number(form.price_in_per_m) || 0), price_out_per_m: Math.max(0, Number(form.price_out_per_m) || 0), updated_at: new Date().toISOString() };
    // Owner rule (2026-12-09): the monthly limit ($0.50) and the daily target change only with the owner's authorisation.
    if ((patch.daily_target !== Number(s.daily_target) || patch.max_monthly_cost_usd !== Number(s.max_monthly_cost_usd)) &&
      !window.confirm(`Change ${patch.daily_target !== Number(s.daily_target) ? `the daily target ${s.daily_target} → ${patch.daily_target}` : ""}${patch.daily_target !== Number(s.daily_target) && patch.max_monthly_cost_usd !== Number(s.max_monthly_cost_usd) ? " and " : ""}${patch.max_monthly_cost_usd !== Number(s.max_monthly_cost_usd) ? `the monthly limit $${s.max_monthly_cost_usd} → $${patch.max_monthly_cost_usd}` : ""}? Only the owner may authorise this; the change is recorded with your account.`)) return;
    const { error } = await db.from("blog_settings").update(patch).eq("id", 1);
    setSaveMsg(error ? error.message : "Saved. The engine uses these settings from its next run.");
    c.reload();
  }
  const today = days[0];
  const coveredToday = fams.filter((f) => grid[f.id]?.[today]).length;
  const runs = c.data?.runs ?? [];
  const measured = runs.filter((r) => Number(r.ai_calls) > 0 && Number(r.cost_usd) > 0);
  const avgCost = measured.length ? measured.reduce((n, r) => n + Number(r.cost_usd), 0) / measured.length : null;
  const priceIn = Number(s?.price_in_per_m ?? 0.1), priceOut = Number(s?.price_out_per_m ?? 0.5);
  const estimate = avgCost ?? (24_000 * priceIn + 7_500 * priceOut) / 1_000_000;
  const monthSpent = (c.data?.monthRuns ?? []).reduce((n, r) => n + Number(r.cost_usd ?? 0), 0);
  const todaySpent = runs.filter((r) => r.local_date === today).reduce((n, r) => n + Number(r.cost_usd ?? 0), 0);
  const failedCost = runs.filter((r) => r.status === "failed").reduce((n, r) => n + Number(r.cost_usd ?? 0), 0);
  const cap = Number(s?.max_monthly_cost_usd ?? 0.5);
  const target = Number(s?.daily_target ?? 0);
  const affordablePerDay = estimate > 0 ? Math.floor(cap / 30 / estimate) : 0;
  const windowRuns = s ? Math.floor((Number(String(s.window_end ?? "21:00").slice(0, 2)) * 60 + Number(String(s.window_end ?? "21:00").slice(3)) - Number(String(s.window_start ?? "06:00").slice(0, 2)) * 60 - Number(String(s.window_start ?? "06:00").slice(3))) / 10) : 0;
  const models = [...new Set(runs.map((r) => r.model).filter(Boolean))];
  const reasonFor = (famId: string, day: string) => {
    if (grid[famId]?.[day]) return "";
    const r = runs.find((x) => x.local_date === day && x.family === famId && x.status !== "published");
    if (r?.error) return r.error;
    const budgetSkip = runs.find((x) => x.local_date === day && x.status === "skipped" && /limit/i.test(x.error ?? ""));
    if (budgetSkip) return budgetSkip.error;
    if (target < fams.length) return `Not scheduled: ${target} runs a day for ${fams.length} families (rotates).`;
    return "No fresh source item for this family.";
  };
  return (
    <div className="space-y-4">
      <ErrorText message={c.error} onRetry={c.reload} />
      {c.loading || !form ? <Loading /> : (
        <>
          <Card title="Daily target and spending">
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Active service families" value={fams.length} hint="from the live catalogue" />
              <Stat label="Covered today (Lagos)" value={`${coveredToday} / ${fams.length}`} warn={coveredToday < fams.length} />
              <Stat label="Spent this month" value={`$${monthSpent.toFixed(4)}`} warn={monthSpent >= cap} hint={`limit $${cap.toFixed(2)} · today $${todaySpent.toFixed(4)}`} />
              <Stat label="Cost per content asset" value={`$${estimate.toFixed(4)}`} hint={avgCost != null ? `measured over ${measured.length} runs` : "estimate until runs are measured"} />
              <Stat label="Estimated daily cost at your target" value={`$${(estimate * target).toFixed(4)}`} hint={`${target} runs/day`} />
              <Stat label="Estimated monthly cost at your target" value={`$${(estimate * target * 30).toFixed(2)}`} warn={estimate * target * 30 > cap} hint={estimate * target * 30 > cap ? "above your limit: the engine stops at the limit" : "within your limit"} />
              <Stat label="Full coverage (1 per family/day)" value={`$${(estimate * fams.length * 30).toFixed(2)}/month`} warn={estimate * fams.length * 30 > cap} hint={`${fams.length} runs/day ≈ $${(estimate * fams.length).toFixed(3)}/day`} />
              <Stat label="Capacity" value={`${Math.min(affordablePerDay, windowRuns)} / day`} hint={`your limit pays for ~${affordablePerDay}/day; the window allows ${windowRuns}`} />
              <Stat label="Failed runs' cost (7 days)" value={`$${failedCost.toFixed(4)}`} />
              <Stat label="Model" value={models.join(", ") || "gpt-6-luna"} hint={`$${priceIn}/1M in · $${priceOut}/1M out`} />
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{s?.price_note}. Costs are measured from the token counts of each run; the engine never starts a run that would take this month past your limit, and spreads the limit evenly over the days left in the month.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.enabled)} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} /> Automation on</label>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(form.coverage_mode)} onChange={(e) => setForm({ ...form, coverage_mode: e.target.checked })} /> Coverage mode (spread runs, one family each)</label>
              <label className="text-xs font-medium">Runs per day (target)<input className="dash-input mt-1" type="number" min={0} max={60} value={String(form.daily_target)} onChange={(e) => setForm({ ...form, daily_target: e.target.value })} /></label>
              <label className="text-xs font-medium">Monthly spending limit (USD)<input className="dash-input mt-1" type="number" min={0} step="0.01" value={String(form.max_monthly_cost_usd)} onChange={(e) => setForm({ ...form, max_monthly_cost_usd: e.target.value })} /></label>
              <label className="text-xs font-medium">Window start<input className="dash-input mt-1" type="time" value={String(form.window_start)} onChange={(e) => setForm({ ...form, window_start: e.target.value })} /></label>
              <label className="text-xs font-medium">Window end<input className="dash-input mt-1" type="time" value={String(form.window_end)} onChange={(e) => setForm({ ...form, window_end: e.target.value })} /></label>
              <label className="text-xs font-medium">Price per 1M input tokens<input className="dash-input mt-1" type="number" min={0} step="0.01" value={String(form.price_in_per_m)} onChange={(e) => setForm({ ...form, price_in_per_m: e.target.value })} /></label>
              <label className="text-xs font-medium">Price per 1M output tokens<input className="dash-input mt-1" type="number" min={0} step="0.01" value={String(form.price_out_per_m)} onChange={(e) => setForm({ ...form, price_out_per_m: e.target.value })} /></label>
            </div>
            <div className="mt-3 flex items-center gap-3"><Btn small tone="primary" onClick={saveSettings}><Save className="h-3.5 w-3.5" aria-hidden="true" />Save settings</Btn>{saveMsg && <span className="text-sm">{saveMsg}</span>}</div>
          </Card>
          <SettingsHistory />
          <Card title="Published content per service family (blog, knowledge base, resources; last 7 days)">
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 pr-3">Family</th>{days.map((d) => <th key={d} className="px-1 py-1 text-center tabular-nums">{d.slice(5)}</th>)}<th className="px-1 py-1 text-center">7 days</th></tr></thead>
              <tbody>{fams.map((f) => {
                const row = grid[f.id] ?? {};
                const total = days.reduce((n, d) => n + (row[d] ?? 0), 0);
                return <tr key={f.id} className="border-t border-border"><td className="py-1.5 pr-3"><Link to={f.href} className="hover:underline">{f.name}</Link></td>{days.map((d) => <td key={d} className="px-1 py-1.5 text-center tabular-nums">{row[d] ? <span className="font-semibold text-emerald-600">{row[d]}</span> : <span className="cursor-help text-muted-foreground" title={`Missed: ${reasonFor(f.id, d)}`}>·</span>}</td>)}<td className={`px-1 py-1.5 text-center tabular-nums ${total ? "" : "text-amber-600"}`}>{total || "missed"}</td></tr>;
              })}</tbody></table></div>
            <p className="mt-2 text-xs text-muted-foreground">Hover a dot to see why that day was missed. Nothing is padded to hit a number: each piece must pass the 20-check quality gate with figures from its sources, then the relevance check (it must genuinely fit its family and meet a distinct reader need). A slot with no relevant story stays empty.</p>
          </Card>
          <Card title="Missed today">
            {fams.filter((f) => !grid[f.id]?.[today]).length === 0 ? <Empty>Every family has content today.</Empty> : (
              <ul className="space-y-1 text-sm">{fams.filter((f) => !grid[f.id]?.[today]).map((f) => <li key={f.id}><strong>{f.name}</strong>: <span className="text-muted-foreground">{reasonFor(f.id, today)}</span></li>)}</ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ settings history */
function SettingsHistory() {
  const h = useLoad(async () => check(await db.from("blog_settings_history").select("*").order("at", { ascending: false }).limit(20)), []);
  return (
    <Card title="Settings changes">
      <ErrorText message={h.error} onRetry={h.reload} />
      {h.loading ? <Loading /> : !h.data?.length ? <Empty>No changes recorded since the record started (9 Dec 2026). Limit and target: as set by the owner.</Empty> : (
        <ul className="divide-y divide-border text-sm">{h.data.map((r) => (
          <li key={r.id} className="py-1.5"><span className="text-xs text-muted-foreground">{when(r.at)} · {r.actor}</span>
            <span className="block">{Object.entries(r.changes ?? {}).map(([k, v]: [string, any]) => `${label(k)}: ${JSON.stringify(v.from)} → ${JSON.stringify(v.to)}`).join(" · ")}</span></li>
        ))}</ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------ content record */
const ACTION_TONE = { published: "good", updated: "info", drafted: "muted", unpublished: "warn", archived: "warn", deleted: "bad" } as const;
function RecordTab() {
  const [filter, setFilter] = useState("all");
  const r = useLoad(async () => {
    let q = db.from("content_audit_log").select("*").order("at", { ascending: false }).limit(300);
    if (filter === "removals") q = q.in("action", ["unpublished", "archived", "deleted"]);
    else if (filter === "attention") q = q.eq("verify_status", "attention");
    else if (filter !== "all") q = q.eq("action", filter);
    return check(await q);
  }, [filter]);
  const rows = r.data ?? [];
  return (
    <div className="space-y-4">
      <Card title="Content record">
        <p className="mb-3 text-xs text-muted-foreground">Every publish, update, unpublish, archive and delete of blog articles, knowledge-base guides, resources and Emma's business facts, with the reason, recorded by the database (it can't be skipped). Each removal is then checked automatically: the page must return 404, be gone from the sitemap and from Emma's active knowledge; published pages that still link to it are listed for you to fix. Bulk deletes are refused unless a reason is recorded. The 53 hand-written knowledge-base guides live in the code and are not touched by the content engine.</p>
        <div className="flex flex-wrap gap-1">{["all", "published", "updated", "removals", "attention"].map((f) => <Btn key={f} small tone={filter === f ? "primary" : undefined} onClick={() => setFilter(f)}>{f === "attention" ? "Needs attention" : label(f)}</Btn>)}<Btn small onClick={() => downloadCsv("content-record.csv", rows.map((x) => ({ at: x.at, type: x.content_type, action: x.action, title: x.title, path: x.path, reason: x.reason, actor: x.actor, verification: x.verify_status ?? "" })))}>Export CSV</Btn></div>
      </Card>
      <Card title={`Entries (${rows.length})`}>
        <ErrorText message={r.error} onRetry={r.reload} />
        {r.loading ? <Loading /> : !rows.length ? <Empty>Nothing here.</Empty> : (
          <ul className="divide-y divide-border text-sm">{rows.map((x) => {
            const v = x.verification ?? {};
            return (
              <li key={x.id} className="py-2">
                <span className="flex flex-wrap items-center gap-2"><Pill tone={ACTION_TONE[x.action] ?? "info"}>{x.action}</Pill><strong className="min-w-0">{x.title ?? x.slug}</strong><span className="text-xs text-muted-foreground">{label(x.content_type)} · {x.path} · {when(x.at)} · {x.actor}</span>
                  {x.verify_status && <Pill tone={x.verify_status === "verified" ? "good" : x.verify_status === "attention" ? "bad" : "info"}>{x.verify_status === "verified" ? "removal verified" : x.verify_status === "attention" ? "needs attention" : "verifying…"}</Pill>}</span>
                <span className="block text-xs">Reason: {x.reason}</span>
                {x.verification && <span className="block text-xs text-muted-foreground">Checked {when(v.checked_at)}: {v.republished ? "published again since (see its later entry)" : x.content_type === "fact" ? `Emma ${v.in_emma_knowledge ? "still uses it ✗" : "no longer uses it ✓"}` : `page ${v.http_status ?? "no answer"}${v.http_status === 404 || v.http_status === 410 ? " ✓" : " ✗"} · sitemap ${v.in_sitemap ? "still listed ✗" : "removed ✓"} · Emma ${v.in_emma_knowledge ? "still knows it ✗" : "forgotten ✓"}${v.linked_from?.length ? ` · still linked from ${v.linked_from.join(", ")}` : " · no internal links left ✓"}`}</span>}
              </li>
            );
          })}</ul>
        )}
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------ SEO monitor */
const ISSUE_LABEL: Record<string, string> = {
  broken_link: "Broken internal link", outdated_link: "Outdated internal link (redirects)", orphaned: "Orphaned page", duplicate_title: "Duplicate title",
  duplicate_description: "Duplicate description", duplicate_content: "Duplicate content", sitemap_error: "Sitemap URL returns an error", sitemap_unreachable: "Sitemap URL didn't answer",
  sitemap_redirect: "Sitemap URL redirects", sitemap_noindex: "Sitemap URL is noindex", canonical_mismatch: "Canonical points elsewhere", canonical_missing: "No canonical",
};
function SeoMonitorTab() {
  const r = useLoad(async () => {
    const [runs, state] = await Promise.all([
      db.from("seo_monitor_runs").select("*").order("id", { ascending: false }).limit(8),
      db.from("content_guard_state").select("*").eq("id", 1).maybeSingle(),
    ]);
    return { runs: check(runs), state: check(state) };
  }, []);
  const [msg, setMsg] = useState("");
  async function runNow() {
    const { error } = await db.from("content_guard_state").update({ seo_run_requested_at: new Date().toISOString() }).eq("id", 1);
    setMsg(error ? error.message : "Requested. The monitor starts within 10 minutes and crawls in batches; refresh this tab to follow it.");
    r.reload();
  }
  const runs = r.data?.runs ?? [];
  const last = runs.find((x) => x.status === "done");
  const running = runs.find((x) => x.status === "running");
  const issues = (last?.issues ?? []) as { kind: string; severity: string; path: string; detail: string; pages?: string[] }[];
  const kinds = [...new Set(issues.map((i) => i.kind))];
  return (
    <div className="space-y-4">
      <Card title="SEO cleanup monitor">
        <p className="mb-3 text-xs text-muted-foreground">Once a day the monitor crawls every sitemap URL and every internal link it finds, and reports outdated URLs (links that redirect), broken internal links, orphaned pages (no internal link points to them), duplicate titles, descriptions and page text, and sitemap inconsistencies (errors, redirects, noindex, wrong canonical). It only reports; it never edits or deletes pages.</p>
        <div className="flex flex-wrap items-center gap-3"><Btn small tone="primary" onClick={runNow} disabled={Boolean(running)}><RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />Run now</Btn><Btn small onClick={r.reload}>Refresh</Btn>{msg && <span className="text-sm">{msg}</span>}</div>
        <ErrorText message={r.error} onRetry={r.reload} />
        {running && <p className="mt-2 text-sm">Crawl in progress (started {when(running.started_at)}, phase: {running.phase}).</p>}
        <p className="mt-2 text-xs text-muted-foreground">Last removal check: {when(r.data?.state?.last_removal_check)} · last crawl started: {when(r.data?.state?.last_seo_run)}</p>
      </Card>
      {r.loading ? <Loading /> : !last ? <Card title="Latest results"><Empty>No finished crawl yet.</Empty></Card> : (
        <Card title={`Latest results: ${when(last.finished_at)} · ${last.pages_checked} URLs · ${issues.length} findings`}>
          {!issues.length ? <Empty>No problems found.</Empty> : kinds.map((k) => {
            const list = issues.filter((i) => i.kind === k);
            return (
              <details key={k} className="border-t border-border py-2" open={list[0].severity === "high"}>
                <summary className="cursor-pointer text-sm"><Pill tone={list[0].severity === "high" ? "bad" : list[0].severity === "medium" ? "warn" : "muted"}>{list[0].severity}</Pill> <strong>{ISSUE_LABEL[k] ?? label(k)}</strong> ({list.length})</summary>
                <ul className="mt-1 space-y-1 text-xs">{list.slice(0, 100).map((i, n) => <li key={n}><a href={i.path} target="_blank" rel="noreferrer" className="font-mono underline">{i.path}</a> — {i.detail}{i.pages?.length ? <span className="text-muted-foreground"> ({i.pages.join(", ")})</span> : null}</li>)}</ul>
              </details>
            );
          })}
        </Card>
      )}
      {runs.length > 1 && <Card title="Recent runs"><ul className="text-xs">{runs.map((x) => <li key={x.id}>{when(x.started_at)} · {x.status} · {x.pages_checked} URLs{x.summary ? ` · ${Object.entries(x.summary).filter(([k]) => !["pages", "sitemap"].includes(k)).map(([k, v]) => `${ISSUE_LABEL[k] ?? k}: ${v}`).join(", ") || "no findings"}` : ""}{x.error ? ` · ${x.error}` : ""}</li>)}</ul></Card>}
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
