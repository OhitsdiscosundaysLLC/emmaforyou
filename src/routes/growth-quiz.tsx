import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { QUIZ_QUESTIONS, QUIZ_DRAFT_KEY, bucketFor, quizMarkdown, rankGaps, readQuizDraft } from "@/lib/quiz-data";
import { catalog } from "@/lib/service-catalog";
import { submitQuiz, buildWa } from "@/lib/leads";
import { pageHead, breadcrumbLd } from "@/lib/seo";

export const Route = createFileRoute("/growth-quiz")({
  component: QuizPage,
  head: () =>
    pageHead({
      title: "Digital Growth Quiz — 10 Questions, 3 Fixes | EmmaForYou",
      description: "Answer 10 yes/no questions to see where your business stands online, and get the three fastest fixes to grow.",
      path: "/growth-quiz",
      jsonLd: [breadcrumbLd([{ name: "Home", path: "/" }, { name: "Growth quiz", path: "/growth-quiz" }])],
    }),
});

const LINKS = Object.fromEntries(catalog().map((c) => [c.id, { name: c.name, href: c.href }]));
const N = QUIZ_QUESTIONS.length;

function QuizPage() {
  const [started, setStarted] = useState(false);
  const [answers, setAnswers] = useState<boolean[]>([]);
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [businessType, setBusinessType] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [copied, setCopied] = useState(false);
  // Focus goes to each new question (or the result) once it has actually mounted (it animates in after the old one
  // leaves), so keyboard and screen-reader users keep their place.
  const focusNext = useRef(false);
  const focusOnMount = (el: HTMLHeadingElement | null) => { if (el && focusNext.current) { focusNext.current = false; el.focus(); } };
  const loaded = useRef(false);

  const step = answers.length; // index of the current question; N = results
  const done = step >= N;
  const score = useMemo(() => answers.filter(Boolean).length, [answers]);
  const result = useMemo(() => bucketFor(score), [score]);
  const gaps = useMemo(() => rankGaps(answers), [answers]);
  const wa = buildWa(`Hi! I just took the EmmaForYou Growth Quiz. My score: ${score}/10 — "${result.title}". I want to talk strategy.`);

  // Answers stay in this browser only, so a reload doesn't lose them.
  useEffect(() => {
    try { const a = readQuizDraft(localStorage.getItem(QUIZ_DRAFT_KEY)); if (a?.length) { setAnswers(a); setStarted(true); } } catch { /* storage blocked */ }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try { if (answers.length) localStorage.setItem(QUIZ_DRAFT_KEY, JSON.stringify(answers)); else localStorage.removeItem(QUIZ_DRAFT_KEY); } catch { /* */ }
  }, [answers]);

  const answer = (yes: boolean) => { focusNext.current = true; setAnswers((a) => (a.length < N ? [...a, yes] : a)); };
  const back = () => { focusNext.current = true; setAnswers((a) => a.slice(0, -1)); };
  const restart = () => { focusNext.current = true; setAnswers([]); setSubmitted(false); setSaveError(""); setStarted(true); };
  const checklist = () => quizMarkdown(answers, LINKS);
  const copy = async () => { try { await navigator.clipboard.writeText(checklist()); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { download(); } };
  const download = () => {
    const href = URL.createObjectURL(new Blob([checklist()], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href, download: `growth-quiz-${score}-of-10.md` });
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(href), 2000);
  };

  async function saveResult(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (whatsapp.replace(/\D/g, "").length < 7) { setSaveError("Add a WhatsApp number so Emmanuel can reply with your fixes."); return; }
    setSaving(true); setSaveError("");
    const res = await submitQuiz({ name: name.trim() || undefined, whatsapp: whatsapp.trim(), business_type: businessType.trim() || undefined, score, result_bucket: result.bucket, no_questions: gaps.map((g) => g.index) });
    setSaving(false);
    if (!res.ok) { setSaveError("We couldn't save your result. Please try again, or message us on WhatsApp."); return; }
    setSubmitted(true);
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="pt-32 pb-24">
        <section className="mx-auto max-w-3xl px-5">
          {!started && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <span className="inline-block rounded-full glass px-4 py-1.5 text-xs font-medium text-muted-foreground">2 minutes · 10 questions</span>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight md:text-6xl">
                What's your <span className="gradient-text">digital growth score?</span>
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground md:text-lg">
                10 simple yes/no questions show where your business stands, and which fixes to tackle first.
              </p>
              <button type="button" onClick={() => { focusNext.current = true; setStarted(true); }} className="btn-primary-gradient mt-8 inline-flex items-center gap-2 rounded-full px-8 py-4 text-base font-semibold text-white">
                Start the quiz →
              </button>
              <p className="mt-3 text-xs text-muted-foreground">Your answers stay in this browser. Nothing is sent unless you choose to save your result.</p>
            </motion.div>
          )}

          {started && !done && (
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="mt-4">
                <h1 className="sr-only">Digital growth quiz</h1>
                <div className="mb-6 flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                  <span>Question {step + 1} / {N}</span>
                  <span>{Math.round((step / N) * 100)}% done</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={N} aria-valuenow={step}>
                  <motion.div className="h-full" style={{ background: "var(--gradient-brand)" }} initial={{ width: 0 }} animate={{ width: `${(step / N) * 100}%` }} />
                </div>
                <div className="mt-10 rounded-3xl border border-border bg-card p-8 text-center">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">{QUIZ_QUESTIONS[step].why}</p>
                  <h2 ref={focusOnMount} tabIndex={-1} className="mt-3 font-display text-2xl font-bold leading-tight outline-none md:text-3xl"><span className="sr-only">Question {step + 1} of {N}: </span>{QUIZ_QUESTIONS[step].q}</h2>
                  <div className="mt-8 grid grid-cols-2 gap-3">
                    <button type="button" onClick={() => answer(true)} className="rounded-2xl border-2 border-border bg-background py-5 font-display text-xl font-bold transition hover:-translate-y-0.5 hover:border-foreground"><span aria-hidden="true">✅ </span>Yes</button>
                    <button type="button" onClick={() => answer(false)} className="rounded-2xl border-2 border-border bg-background py-5 font-display text-xl font-bold transition hover:-translate-y-0.5 hover:border-foreground"><span aria-hidden="true">❌ </span>No</button>
                  </div>
                  <div className="mt-6 flex justify-between text-sm">
                    {step > 0 ? <button type="button" onClick={back} className="font-semibold text-muted-foreground underline">← Change last answer</button> : <span />}
                    {step > 0 && <button type="button" onClick={restart} className="text-muted-foreground underline">Start again</button>}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}

          {started && done && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="print-area rounded-3xl p-1" style={{ background: "var(--gradient-brand)" }}>
                <div className="rounded-[22px] bg-card p-8 text-center">
                  <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full text-5xl text-white" style={{ background: result.color }} aria-hidden="true">{result.emoji}</div>
                  <h1 ref={focusOnMount} tabIndex={-1} className="mt-5 outline-none">
                    <span className="block font-display text-7xl font-extrabold">{score}<span className="text-3xl text-muted-foreground">/10</span></span>
                    <span className="mt-3 block font-display text-3xl font-bold">{result.title}</span>
                  </h1>
                  <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{result.headline}</p>

                  {gaps.length > 0 && (
                    <div className="mt-8 rounded-2xl bg-muted/50 p-5 text-left">
                      <h2 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">Your fixes, most important first</h2>
                      <ol className="mt-3 space-y-3">
                        {gaps.map((g, i) => (
                          <li key={g.index} className={`flex gap-3 text-sm ${i < 3 ? "" : "opacity-90"}`}>
                            <span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${i < 3 ? "bg-[var(--emma-violet)] text-white" : "bg-muted text-foreground"}`} aria-hidden="true">{i + 1}</span>
                            <span>
                              <span className="font-medium text-foreground">{g.fix}</span>
                              {i < 3 && <span className="sr-only"> (top priority)</span>}
                              {LINKS[g.help] && <> <Link to={LINKS[g.help].href} className="no-print whitespace-nowrap font-semibold text-foreground underline underline-offset-2">How {LINKS[g.help].name} helps</Link></>}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div className="no-print mt-6 flex flex-wrap justify-center gap-2 text-sm">
                    <button type="button" onClick={copy} className="rounded-full border border-border px-4 py-2 font-semibold">{copied ? "Copied" : "Copy my checklist"}</button>
                    <button type="button" onClick={download} className="rounded-full border border-border px-4 py-2 font-semibold">Download checklist</button>
                    <button type="button" onClick={() => window.print()} className="rounded-full border border-border px-4 py-2 font-semibold">Print or save as PDF</button>
                    <button type="button" onClick={back} className="rounded-full px-4 py-2 text-muted-foreground underline">Change last answer</button>
                    <button type="button" onClick={restart} className="rounded-full px-4 py-2 text-muted-foreground underline">Retake the quiz</button>
                    <span role="status" className="sr-only">{copied ? "Checklist copied" : ""}</span>
                  </div>

                  {!submitted ? (
                    <form onSubmit={saveResult} noValidate className="no-print mt-8 grid gap-3 border-t border-border pt-6 text-left">
                      <p className="text-sm font-semibold">Want Emmanuel to send you a plan for these fixes? <span className="font-normal text-muted-foreground">Optional.</span></p>
                      <label className="text-sm font-medium">WhatsApp number<input className="input mt-1" inputMode="tel" autoComplete="tel" value={whatsapp} maxLength={40} onChange={(e) => { setWhatsapp(e.target.value); setSaveError(""); }} aria-invalid={Boolean(saveError && /WhatsApp/.test(saveError))} aria-describedby={saveError ? "quiz-save-err" : undefined} /></label>
                      <label className="text-sm font-medium">Your name <span className="font-normal text-muted-foreground">(optional)</span><input className="input mt-1" autoComplete="name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} /></label>
                      <label className="text-sm font-medium">Business type <span className="font-normal text-muted-foreground">(optional)</span><input className="input mt-1" placeholder="e.g. Salon, online store" value={businessType} maxLength={60} onChange={(e) => setBusinessType(e.target.value)} /></label>
                      <p className="text-xs text-muted-foreground">Sending saves your score, which answers were "No", your number and the optional details, so EmmaForYou can reply. <a href="/privacy" className="underline">Privacy</a></p>
                      <button disabled={saving} className="btn-primary-gradient inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 font-semibold text-white disabled:opacity-60">{saving ? "Sending…" : "Send my result to EmmaForYou"}</button>
                      {saveError && <p id="quiz-save-err" role="alert" className="text-sm text-red-700 dark:text-red-300">{saveError}</p>}
                    </form>
                  ) : (
                    <>
                    <p role="status" className="mt-6 text-sm font-medium text-emerald-700 dark:text-emerald-300">Result saved. EmmaForYou has your number and your fixes, so they can reply to you on WhatsApp. If you want to talk now, message us directly:</p>
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-gold no-print mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm">Talk to a strategist on WhatsApp →</a>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
