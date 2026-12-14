import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, BookOpen, CalendarDays, Loader2, MessageCircle, Mic, MicOff, RotateCcw, Send, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { speak, stopSpeaking, useSpeechInput, canSpeak } from "@/lib/use-voice";
import { track } from "@/lib/analytics";
import type { SearchHit } from "@/lib/site-search";
import { QUESTIONS, recommend, profileText, BUSINESSES, type Answers, type Recommendation } from "@/lib/qualify";
import { buildWa } from "@/lib/leads";
import { supabase } from "@/integrations/supabase/client";
import NextCallTimes from "./NextCallTimes";

type SearchModule = typeof import("@/lib/site-search");
type QKey = (typeof QUESTIONS)[number]["key"];
type EscalateInfo = { reason: "low_confidence" | "asked_for_person" | "custom_request" | "visitor_choice"; question: string; service?: string };
type Msg = {
  role: "user" | "assistant"; content: string; links?: { label: string; path: string }[]; offline?: boolean; ask?: QKey; rec?: Recommendation;
  /** Pages the answer came from (shown as sources). */
  sources?: { title: string; path: string; kind: string }[];
  /** Handoff to a person with the conversation summary prefilled. */
  handoff?: { whatsapp: string; book: string } | null;
  low?: boolean;
  /** Offer to pass this question to the team (consent form). Not kept in storage. */
  escalate?: EscalateInfo;
};
/** The chat is kept in this browser for 7 days so a returning visitor carries on where they left off. */
const CHAT_KEY = "efy_ask_chat_v2";
const CHAT_DAYS = 7;
const HUMAN_ASK = /\b(human|person|someone|agent|emmanuel|call me|speak to|talk to|representative|owner)\b/i;
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-"[b % 64]).join("");
function loadChat(): { id: string; messages: Msg[]; leadSaved: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(CHAT_KEY) || "null");
    if (!v || typeof v.id !== "string" || !Array.isArray(v.messages) || Date.now() - Number(v.at) > CHAT_DAYS * 864e5) return null;
    return { id: v.id, messages: v.messages.slice(-30), leadSaved: Boolean(v.leadSaved) };
  } catch { return null; }
}
/** What is stored for a chat (without the timestamp), so two open chats don't keep re-saving each other. */
const storedShape = (id: string, leadSaved: boolean, messages: Msg[]) =>
  JSON.stringify({ id, leadSaved, messages: messages.filter((m) => !m.ask).slice(-30).map(({ rec: _r, escalate: _e, ...m }) => m) });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const leadsDb = supabase as unknown as { from: (t: string) => any };
const QUICK = "Get a recommendation in 4 quick taps";

export const GREETING = "Hi! I'm Emma AI, your EmmaForYou assistant.\n\nI can help you explore our services, understand what your business needs, compare solutions, plan a project and get started.\n\nWhat are you looking to achieve?";
/** Conversation starters: each maps to a real catalogue service family. */
export const STARTERS = [
  "I need a website for my business",
  "Help me choose the right AI automation",
  "I want to build an online store",
  "I need help with SEO and Google visibility",
  "I want to develop an app",
  "I have a game idea I want to build",
  "I need architecture or interior design",
  "I need professional writing or translation",
  "I need a 2D or 3D animation video",
  "I'm not sure what my business needs",
];
/** A question handed over before the floating chat mounted (efy-open-ask fired while it was closed). */
export const pendingAsk: { current: unknown } = { current: undefined };

/**
 * Emma AI chat: one conversation shared by the floating chat (variant "modal") and the homepage section ("inline"),
 * kept in this browser for 7 days. Answers come from /api/assistant (grounded in the site's own content, cited).
 * When Emma can't answer or the visitor wants a person, the visitor can pass the question to the team with consent
 * (/api/assistant-escalate → admin inbox at /dashboard/emma).
 */
export default function EmmaChat({ variant, onClose, onNavigate, starterCount = 4 }: { variant: "modal" | "inline"; onClose?: () => void; onNavigate?: () => void; starterCount?: number }) {
  const instance = useRef(Math.random().toString(36).slice(2));
  const lastSaved = useRef("");
  const busyRef = useRef(false);
  const inputId = variant === "inline" ? "emma-inline-input" : "ask-input";
  const titleId = variant === "inline" ? "emma-inline-title" : "ask-title";
  const starters = STARTERS.slice(0, starterCount);
  const [mod, setMod] = useState<SearchModule | null>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: GREETING }]);
  const [chatId, setChatId] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leadSaved, setLeadSaved] = useState(false);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [asking, setAsking] = useState<QKey | null>(null);
  const [savedName, setSavedName] = useState("");
  const [voiceReplies, setVoiceReplies] = useState(false);
  const [speakable, setSpeakable] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pathname = useRouterState({ select: (st) => st.location.pathname });

  useEffect(() => { setSpeakable(canSpeak()); }, []);
  // Restore the last conversation (7 days), or start a new one.
  useEffect(() => {
    const saved = loadChat();
    if (saved && saved.messages.length > 1) { lastSaved.current = storedShape(saved.id, saved.leadSaved, saved.messages); setMessages(saved.messages); setChatId(saved.id); setLeadSaved(saved.leadSaved); }
    else setChatId(newId());
  }, []);
  useEffect(() => {
    if (!chatId || messages.length < 2) return;
    try {
      const shape = storedShape(chatId, leadSaved, messages);
      if (shape === lastSaved.current) return;
      lastSaved.current = shape;
      localStorage.setItem(CHAT_KEY, JSON.stringify({ ...JSON.parse(shape), at: Date.now() }));
      window.dispatchEvent(new CustomEvent("efy-chat-sync", { detail: instance.current }));
    } catch { /* storage full or blocked */ }
  }, [messages, chatId, leadSaved]);
  // The homepage chat and the floating chat are one conversation: reload when the other one changes it.
  useEffect(() => {
    const onSync = (e: Event) => {
      if ((e as CustomEvent<string>).detail === instance.current || busyRef.current) return;
      const saved = loadChat();
      if (saved) { lastSaved.current = storedShape(saved.id, saved.leadSaved, saved.messages); setMessages(saved.messages); setChatId(saved.id); setLeadSaved(saved.leadSaved); }
      else { lastSaved.current = ""; setMessages([{ role: "assistant", content: GREETING }]); setChatId(newId()); setLeadSaved(false); }
    };
    window.addEventListener("efy-chat-sync", onSync);
    return () => window.removeEventListener("efy-chat-sync", onSync);
  }, []);
  function downloadChat() {
    const lines = [`Chat with Emma AI (EmmaForYou), ${new Date().toUTCString()}`, ""];
    for (const m of messages) {
      lines.push(`${m.role === "user" ? "You" : "Emma"}: ${m.content}`);
      const src = (m as { sources?: { title?: string; href?: string }[] }).sources ?? [];
      if (src.length) lines.push(`  Sources: ${src.map((x) => `${x.title ?? ""} (https://www.emmaforyou.online${x.href ?? ""})`).join("; ")}`);
      lines.push("");
    }
    const href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href, download: "emma-ai-chat.txt" });
    document.body.appendChild(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(href), 2000);
  }
  function newChat() {
    try { localStorage.removeItem(CHAT_KEY); lastSaved.current = ""; window.dispatchEvent(new CustomEvent("efy-chat-sync", { detail: instance.current })); } catch { /* ignore */ }
    setMessages([{ role: "assistant", content: GREETING }]); setChatId(newId()); setLeadSaved(false); setAnswers({}); setAsking(null); setError(""); setHits([]);
    track("assistant_new_chat");
  }
  // Site search loads on first use (modal: when opened; inline: on first focus or send).
  const loadSearch = () => { if (!mod) import("@/lib/site-search").then(setMod).catch(() => {}); };
  useEffect(() => {
    if (variant !== "modal") return;
    loadSearch();
    window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose?.(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); stopSpeaking(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);
  // Other tools (e.g. the solution finder) can open Ask with a question already filled in.
  useEffect(() => {
    if (variant !== "modal") return;
    const onOpen = (e: Event) => {
      const q = (e as CustomEvent<unknown>).detail;
      if (typeof q === "string" && q.trim()) window.setTimeout(() => setInput(q.slice(0, 780)), 80);
      // { qualify: true, business?: "salon" } starts the quick recommendation (e.g. from an industry page).
      if (q && typeof q === "object" && (q as { qualify?: boolean }).qualify) {
        const b = (q as { business?: string }).business;
        window.setTimeout(() => startQualify(BUSINESSES.some((x) => x.id === b) ? (b as Answers["business"]) : undefined), 80);
      }
    };
    window.addEventListener("efy-open-ask", onOpen);
    // A question passed when the chat opened (the event fired before this component mounted).
    if (pendingAsk.current !== undefined) { const d = pendingAsk.current; pendingAsk.current = undefined; window.setTimeout(() => onOpen(new CustomEvent("efy-open-ask", { detail: d })), 0); }
    return () => window.removeEventListener("efy-open-ask", onOpen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant]);
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" }); }, [messages, busy]);

  async function send(text: string, fromVoice = false) {
    const content = text.trim();
    if (!content || busy) return;
    setInput("");
    setError("");
    loadSearch();
    if (mod) setHits(mod.searchSite(content, 3));
    const history: Msg[] = [...messages, { role: "user", content }];
    setMessages(history);
    setBusy(true); busyRef.current = true;
    track("assistant_message", { voice: fromVoice, page: pathname });
    try {
      const res = await fetch("/api/assistant", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: pathname, leadSaved, conversationId: chatId || undefined, profile: profileText(answers) || undefined, messages: history.slice(1).filter((m) => m.content.trim()).slice(-20).map(({ role, content: c }) => ({ role, content: c.slice(0, 800) })) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Emma is unavailable right now.");
      const escalate: EscalateInfo | undefined = data.escalate ? { reason: data.confidence === "low" ? "low_confidence" : HUMAN_ASK.test(content) ? "asked_for_person" : "custom_request", question: content, service: typeof data.service === "string" ? data.service : undefined } : undefined;
      setMessages((m) => [...m, { role: "assistant", content: data.reply, links: data.links, offline: !!data.offline, sources: Array.isArray(data.sources) ? data.sources : [], handoff: data.handoff ?? null, low: data.confidence === "low", escalate }]);
      if (data.handoff) track("assistant_handoff_offered", { page: pathname });
      if (data.qualification) track("assistant_qualified", { status: data.qualification, page: pathname });
      if (data.newLead) { setLeadSaved(true); track("assistant_lead", { page: pathname }); }
      if (voiceReplies || fromVoice) speak(data.reply);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false); busyRef.current = false;
    }
  }

  /** Quick qualification: one tap per question, then a recommendation from the site's own plans and pages. */
  function startQualify(business?: Answers["business"]) {
    if (asking) return;
    track("assistant_qualify_start", { page: pathname, preset: business ?? "" });
    const start: Partial<Answers> = business ? { business } : {};
    setAnswers(start);
    const first = QUESTIONS.find((q) => !(q.key in start))!;
    setAsking(first.key);
    setMessages((m) => [...m, ...(business ? [] : [{ role: "user" as const, content: QUICK }]), { role: "assistant", content: first.ask, ask: first.key }]);
  }
  function answer(key: QKey, id: string, label: string) {
    const next = { ...answers, [key]: id } as Partial<Answers>;
    setAnswers(next);
    const q = QUESTIONS.find((x) => !(x.key in next));
    if (q) {
      setAsking(q.key);
      setMessages((m) => [...m, { role: "user", content: label }, { role: "assistant", content: q.ask, ask: q.key }]);
      return;
    }
    setAsking(null);
    const rec = recommend(next as Answers);
    track("assistant_qualified", { page: pathname, temperature: rec.temperature, plan: rec.plan ?? "call" });
    setMessages((m) => [...m, { role: "user", content: label }, { role: "assistant", content: rec.message, links: rec.links, rec }]);
  }

  const voice = useSpeechInput({ onFinal: (t) => send(t, true) });

  return (
    <>
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[var(--emma-violet)] text-white"><Sparkles className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <h2 id={titleId} className="text-sm font-semibold text-foreground">Emma AI · EmmaForYou assistant</h2>
                  <p className="text-xs text-muted-foreground">Answers from our own pages · a person takes over any time</p>
                </div>
                {speakable && (
                  <button onClick={() => { setVoiceReplies((v) => !v); stopSpeaking(); }} aria-pressed={voiceReplies} aria-label={voiceReplies ? "Turn spoken replies off" : "Read replies aloud"}
                    className={`grid h-8 w-8 place-items-center rounded-full ${voiceReplies ? "bg-[var(--emma-violet)] text-white" : "text-muted-foreground hover:bg-muted"}`}>
                    {voiceReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                  </button>
                )}
                {messages.length > 1 && <button onClick={newChat} aria-label="Start a new chat" title="New chat" className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"><RotateCcw className="h-4 w-4" /></button>}
                {onClose && <button onClick={onClose} aria-label="Close" className="grid h-8 w-8 place-items-center rounded-full text-muted-foreground hover:bg-muted"><X className="h-4 w-4" /></button>}
              </div>

              <div ref={listRef} className={`flex-1 space-y-3 overflow-y-auto bg-background/60 px-4 py-4 ${variant === "inline" ? "min-h-[300px]" : ""}`} aria-live="polite">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className="max-w-[85%] space-y-1.5">
                      <div className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "rounded-br-md bg-[var(--emma-violet)] text-white" : "rounded-bl-md border border-border bg-card text-foreground"}`}>{m.content}</div>
                      {m.offline && <p className="text-[11px] text-muted-foreground">Automatic reply: the AI assistant is offline right now.</p>}
                      {m.sources && m.sources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground" data-ask-sources>
                          <BookOpen className="h-3 w-3" aria-hidden="true" /><span>From:</span>
                          {m.sources.map((src) => (
                            <Link key={src.path} to={src.path} onClick={() => { onNavigate?.(); track("assistant_source_click", { path: src.path }); }} className="max-w-[12rem] truncate rounded-full bg-muted px-2 py-0.5 font-medium text-foreground/80 hover:text-[var(--emma-violet)]">{src.title}</Link>
                          ))}
                        </div>
                      )}
                      {m.handoff && (
                        <div className="flex flex-wrap gap-1.5" data-ask-handoff>
                          <a href={m.handoff.whatsapp} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { from: "ask_emma_handoff" })} className="inline-flex items-center gap-1.5 rounded-full bg-[#25d366] px-3 py-1.5 text-xs font-semibold text-white"><MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />Continue with Emmanuel on WhatsApp</a>
                          <Link to="/book" onClick={() => { onNavigate?.(); track("assistant_handoff_book"); }} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-[var(--emma-violet)]"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />Book a free call</Link>
                        </div>
                      )}
                      {m.escalate && i === messages.length - 1 && !leadSaved && (
                        <EscalateCard chatId={chatId} page={pathname} info={m.escalate} onDone={(text) => { setLeadSaved(true); setMessages((ms) => [...ms.map((x, k) => (k === ms.length - 1 ? { ...x, escalate: undefined } : x)), { role: "assistant" as const, content: text }]); }} />
                      )}
                      {m.ask && asking === m.ask && i === messages.length - 1 && (
                        <div className="flex flex-wrap gap-1.5" role="group" aria-label={m.content} data-qualify={m.ask}>
                          {QUESTIONS.find((q) => q.key === m.ask)!.options.map((o) => (
                            <button key={o.id} type="button" onClick={() => answer(m.ask!, o.id, o.label)} className="rounded-full border border-[var(--emma-violet)]/40 bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-[var(--emma-violet)] hover:bg-[var(--emma-violet)]/5">{o.label}</button>
                          ))}
                        </div>
                      )}
                      {m.rec && <RecNext rec={m.rec} page={pathname} leadSaved={leadSaved} savedName={savedName} onSaved={(n) => { setSavedName(n); setLeadSaved(true); }} />}
                      {m.links && m.links.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {m.links.map((l) => l.path.includes("#") ? (
                            <a key={l.path} href={l.path} onClick={() => onNavigate?.()} className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-[var(--emma-violet)] hover:border-[var(--emma-violet)]">
                              {l.label} <ArrowRight className="h-3 w-3" />
                            </a>
                          ) : (
                            <Link key={l.path} to={l.path} onClick={() => onNavigate?.()} className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-[var(--emma-violet)] hover:border-[var(--emma-violet)]">
                              {l.label} <ArrowRight className="h-3 w-3" />
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {busy && (
                  <div className="flex justify-start"><div className="flex gap-1 rounded-2xl rounded-bl-md border border-border bg-card px-3.5 py-3" aria-label="Emma is typing">
                    {[0, 1, 2].map((d) => <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${d * 0.15}s` }} />)}
                  </div></div>
                )}
                {messages.length === 1 && !busy && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => startQualify()} className="rounded-full bg-[var(--emma-violet)] px-3 py-1.5 text-xs font-semibold text-white">{QUICK}</button>
                    {starters.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs text-foreground hover:border-[var(--emma-violet)]">{s}</button>)}
                  </div>
                )}
                {messages.length > 2 && !busy && !asking && !answers.timing && messages[messages.length - 1].role === "assistant" && !messages[messages.length - 1].rec && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button onClick={() => startQualify()} className="rounded-full border border-[var(--emma-violet)]/50 bg-card px-3 py-1.5 text-xs font-semibold text-[var(--emma-violet)]">{QUICK}</button>
                    {/* Human handover: the conversation so far goes with them, so they don't repeat themselves. */}
                    <a data-ask-human href={buildWa(`Hi Emmanuel, I was chatting with Emma on your website (${pathname}). My questions:\n${messages.filter((m) => m.role === "user").slice(-3).map((m) => `• ${m.content.slice(0, 160)}`).join("\n")}`)} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { from: "ask_emma_handover" })} className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:border-[#25d366]">Talk to a person on WhatsApp</a>
                  </div>
                )}
                {hits.length > 0 && (
                  <div className="rounded-2xl border border-dashed border-border p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Related on this site</p>
                    <ul className="mt-1.5 space-y-1">
                      {hits.map((h) => <li key={h.href + h.title}><a href={h.href} onClick={() => onNavigate?.()} className="text-sm text-foreground hover:text-[var(--emma-violet)]">{h.title}</a></li>)}
                    </ul>
                  </div>
                )}
              </div>

              {(error || voice.error) && <p role="alert" className="px-4 pt-2 text-xs text-red-600">{error || voice.error}</p>}
              <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-border p-3">
                {voice.supported && (
                  <button type="button" onClick={() => (voice.listening ? voice.stop() : voice.start())} disabled={busy} aria-pressed={voice.listening} aria-label={voice.listening ? "Stop listening" : "Ask by voice"}
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition ${voice.listening ? "animate-pulse border-red-500 bg-red-500 text-white" : "border-border bg-card text-foreground hover:border-[var(--emma-violet)]"}`}>
                    {voice.listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                  </button>
                )}
                <label htmlFor={inputId} className="sr-only">Message Emma AI</label>
                <input id={inputId} ref={inputRef} onFocus={loadSearch} value={voice.listening ? voice.interim || "Listening…" : input} readOnly={voice.listening} onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Emma AI about your project…" maxLength={800} className="h-11 min-w-0 flex-1 rounded-full border border-input bg-background px-4 text-sm text-foreground outline-none focus:border-[var(--emma-violet)]" />
                <button type="submit" disabled={busy || !input.trim()} aria-label="Send" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--emma-violet)] text-white disabled:opacity-40">
                  {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Send className="h-5 w-5" aria-hidden="true" />}
                </button>
              </form>
              <p className="flex flex-wrap items-center gap-x-2 px-4 pb-3 text-[11px] text-muted-foreground" data-chat-privacy>
                <span>Chats stay in this browser for 7 days and are saved by EmmaForYou for up to 90 days to improve answers (longer if you pass a question to the team). Don't share passwords or payment details. <Link to="/privacy" className="underline">Privacy</Link></span>
                {messages.length > 1 && <button type="button" onClick={downloadChat} className="font-semibold text-foreground underline">Download this chat</button>}
              </p>
    </>
  );
}

/**
 * "Pass my question to the team" (master spec part 5): only the details needed, explicit consent, saved through
 * /api/assistant-escalate. The confirmation says the question was saved, never that someone was notified.
 */
function EscalateCard({ chatId, page, info, onDone }: { chatId: string; page: string; info: EscalateInfo; onDone: (text: string) => void }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [method, setMethod] = useState<"email" | "whatsapp" | "phone">("email");
  const [contact, setContact] = useState("");
  const [business, setBusiness] = useState("");
  const [question, setQuestion] = useState(info.question);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const [err, setErr] = useState("");
  const contactOk = method === "email" ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.trim()) : contact.replace(/\D/g, "").length >= 7;
  const ok = name.trim() && contactOk && question.trim().length >= 3 && consent && chatId;
  async function save(e: FormEvent) {
    e.preventDefault();
    if (state === "saving") return;
    if (!ok) {
      const miss = [!name.trim() && "your name", !contactOk && (method === "email" ? "a valid email" : "a number with country code"), question.trim().length < 3 && "your question", !consent && "the consent tick"].filter(Boolean);
      setState("error"); setErr(`Please add ${miss.join(", ")}.`); return;
    }
    setState("saving"); setErr("");
    try {
      const res = await fetch("/api/assistant-escalate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ conversationId: chatId, name: name.trim(), contact: contact.trim(), method, business: business.trim(), question: question.trim(), page, service: info.service, reason: info.reason, consent: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.message || "That didn't save.");
      track("assistant_escalated", { page, reason: info.reason });
      track("lead_submitted", { source: "Emma AI escalation" });
      onDone(String(data.reply));
    } catch (x) { setState("error"); setErr(x instanceof Error ? x.message : "That didn't save."); }
  }
  if (!open) {
    return (
      <button type="button" data-ask-escalate onClick={() => { setOpen(true); track("assistant_escalate_open", { page }); }} className="inline-flex items-center gap-1.5 rounded-full border border-[var(--emma-violet)]/50 bg-card px-3 py-1.5 text-xs font-semibold text-[var(--emma-violet)] hover:border-[var(--emma-violet)]">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />Pass my question to the EmmaForYou team
      </button>
    );
  }
  const fid = `esc-${chatId.slice(0, 6)}`;
  return (
    <form onSubmit={save} className="mt-1 grid gap-2 rounded-2xl border border-border bg-card p-3" aria-label="Pass your question to the team" data-ask-escalate-form>
      <p className="text-xs text-muted-foreground">The team reviews it with this conversation, so you won't need to repeat yourself. We only use these details to answer you.</p>
      <label className="sr-only" htmlFor={`${fid}-q`}>Your question</label>
      <textarea id={`${fid}-q`} value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1200} rows={2} className="rounded-xl border border-input bg-background px-3 py-2 text-xs" />
      <label className="sr-only" htmlFor={`${fid}-n`}>Your name</label>
      <input id={`${fid}-n`} placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" className="h-9 rounded-full border border-input bg-background px-3 text-xs" />
      <div className="flex gap-1.5" role="radiogroup" aria-label="How should we reply?">
        {([["email", "Email"], ["whatsapp", "WhatsApp"], ["phone", "Phone"]] as const).map(([id, l]) => (
          <button key={id} type="button" role="radio" aria-checked={method === id} onClick={() => setMethod(id)} className={`rounded-full border px-3 py-1 text-xs ${method === id ? "border-[var(--emma-violet)] bg-[var(--emma-violet)] text-white" : "border-border bg-background text-foreground"}`}>{l}</button>
        ))}
      </div>
      <label className="sr-only" htmlFor={`${fid}-c`}>{method === "email" ? "Email address" : "Phone number with country code"}</label>
      <input id={`${fid}-c`} placeholder={method === "email" ? "you@business.com" : "Number with country code, e.g. +234…"} value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} inputMode={method === "email" ? "email" : "tel"} autoComplete={method === "email" ? "email" : "tel"} className="h-9 rounded-full border border-input bg-background px-3 text-xs" />
      <label className="sr-only" htmlFor={`${fid}-b`}>Business name (optional)</label>
      <input id={`${fid}-b`} placeholder="Business name (optional)" value={business} onChange={(e) => setBusiness(e.target.value)} maxLength={160} autoComplete="organization" className="h-9 rounded-full border border-input bg-background px-3 text-xs" />
      <label className="flex items-start gap-2 text-[11px] text-muted-foreground"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" /> I agree that EmmaForYou may store these details and this conversation to answer my question (<Link to="/privacy" className="underline">privacy</Link>).</label>
      <button type="submit" disabled={state === "saving"} className="rounded-full bg-[var(--emma-violet)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">{state === "saving" ? "Saving…" : "Send my question"}</button>
      {state === "error" && <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">{err} You can also message us on WhatsApp.</p>}
    </form>
  );
}

/** After the recommendation: real call times, WhatsApp with the answers, or leave a number (saved as a qualified lead). */
function RecNext({ rec, page, leadSaved, savedName, onSaved }: { rec: Recommendation; page: string; leadSaved: boolean; savedName: string; onSaved: (name: string) => void }) {
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "saving" | "done" | "error">("idle");
  const isEmail = contact.includes("@");
  const ok = name.trim() && (isEmail ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.trim()) : contact.replace(/\D/g, "").length >= 7) && consent;
  const wa = buildWa(`Hi Emmanuel, Emma (your website assistant) suggested I talk to you.\n${rec.summary.split("\n").filter((l) => !l.startsWith("Lead:")).join("\n")}`);
  const [miss, setMiss] = useState("");
  async function save(e: FormEvent) {
    e.preventDefault();
    if (state === "saving") return;
    if (!ok) { setMiss(`Please add ${[!name.trim() && "your name", !(isEmail ? /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(contact.trim()) : contact.replace(/\D/g, "").length >= 7) && "a WhatsApp number or email", !consent && "the tick"].filter(Boolean).join(", ")}.`); return; }
    setMiss("");
    setState("saving");
    const { error } = await leadsDb.from("tool_requests").insert({
      tool: "Ask Emma (qualified)", name: name.trim().slice(0, 120),
      whatsapp: isEmail ? null : contact.trim().slice(0, 40), email: isEmail ? contact.trim().slice(0, 200) : null,
      summary: `${rec.summary}\nPage: ${page}`.slice(0, 3000),
    });
    if (error) { setState("error"); return; }
    setState("done"); onSaved(name.trim().split(" ")[0]);
    track("lead_submitted", { source: "Ask Emma (qualified)", temperature: rec.temperature });
  }
  return (
    <div className="mt-2 space-y-2 rounded-2xl border border-border bg-card p-3" data-rec={rec.temperature}>
      <NextCallTimes source="ask-emma" compact title="Pick a free call time" />
      <a href={wa} target="_blank" rel="noopener noreferrer" onClick={() => track("whatsapp_click", { from: "ask-emma-rec" })} className="flex items-center justify-center gap-2 rounded-full bg-[#25d366] px-4 py-2 text-xs font-semibold text-white">Send this to Emmanuel on WhatsApp</a>
      {leadSaved || state === "done" ? (
        <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedName ? `Thanks ${savedName}! Your details and answers are saved, so EmmaForYou can reply to you.` : "Your details are already saved."}</p>
      ) : (
        <form onSubmit={save} className="grid gap-2" aria-label="Leave your details">
          <p className="text-xs text-muted-foreground">Or leave your details so EmmaForYou can message you:</p>
          <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="h-9 rounded-full border border-input bg-background px-3 text-xs" />
          <input aria-label="WhatsApp number or email" placeholder="WhatsApp number (with country code) or email" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} className="h-9 rounded-full border border-input bg-background px-3 text-xs" />
          <label className="flex items-start gap-2 text-[11px] text-muted-foreground"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" /> EmmaForYou may contact me about this.</label>
          <button type="submit" disabled={state === "saving"} className="rounded-full bg-[var(--emma-violet)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">{state === "saving" ? "Sending…" : "Send my details"}</button>
          {miss && <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">{miss}</p>}
          {state === "error" && <p role="alert" className="text-[11px] text-red-700 dark:text-red-300">That didn't send. Please try WhatsApp instead.</p>}
        </form>
      )}
    </div>
  );
}
