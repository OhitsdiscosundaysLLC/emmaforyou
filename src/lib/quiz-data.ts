/**
 * `weight` orders the fixes (how directly the gap loses enquiries that already exist, then reach, then planning);
 * `help` is a service-catalogue id (lib/service-catalog.ts), checked in tests/tools/quiz.spec.ts.
 */
export const QUIZ_QUESTIONS = [
  { q: "Do you get at least 5 new leads per week from online channels?", why: "Digital reach assessment", noFix: "Few online leads — people looking for what you sell aren't finding or contacting you", weight: 8, help: "exp-lead-generation" },
  { q: "Do you have a professional website that loads in under 3 seconds?", why: "Website presence and quality", noFix: "Website is too slow or non-existent — visitors leave before viewing", weight: 9, help: "svc-website-design" },
  { q: "Do you post content on social media at least 4 times per week?", why: "Content consistency check", noFix: "Inconsistent social media — your brand is easy to forget", weight: 4, help: "svc-social-media" },
  { q: "Do you respond to every customer enquiry within 1 hour?", why: "Response speed and automation need", noFix: "Slow response time — leads go cold while you're busy", weight: 10, help: "svc-ai-automation" },
  { q: "Do you run paid ads (Facebook, Google, or TikTok) for your business?", why: "Paid acquisition assessment", noFix: "No paid acquisition — you rely on organic reach alone", weight: 3, help: "svc-ad-marketing" },
  { q: "Do you have an email list with at least 200 subscribers?", why: "Owned audience assessment", noFix: "No email list — you don't own your audience", weight: 5, help: "svc-email-marketing" },
  { q: "Do you know exactly which marketing channel generates your most revenue?", why: "Analytics and attribution clarity", noFix: "No attribution — guessing where to invest your budget", weight: 6, help: "exp-analytics" },
  { q: "Do you have a system that automatically follows up with leads who didn't buy?", why: "Automation and conversion need", noFix: "No follow-up automation — most leads vanish without a single nudge", weight: 9, help: "exp-crm-systems" },
  { q: "Has your revenue grown by at least 20% in the last 12 months?", why: "Overall growth trajectory", noFix: "Growth has stalled — worth checking where enquiries and sales drop off", weight: 2, help: "exp-conversion-rate-optimisation" },
  { q: "Do you have a clear digital strategy planned for the next 3 months?", why: "Strategic planning assessment", noFix: "No strategy — reacting instead of leading", weight: 7, help: "exp-digital-strategy" },
];

export interface QuizResult {
  bucket: string;
  title: string;
  headline: string;
  color: string;
  emoji: string;
}

export function bucketFor(score: number): QuizResult {
  if (score <= 3) return { bucket: "0-3", title: "The Invisible Business", headline: "Your business is almost completely invisible online — and it's costing you customers every single day.", color: "#d4186b", emoji: "😬" };
  if (score <= 5) return { bucket: "4-5", title: "The Struggling Hustler", headline: "You're working hard, but not working smart. Some digital presence, but it's scattered and inconsistent.", color: "#f97316", emoji: "💪" };
  if (score <= 7) return { bucket: "6-7", title: "The Growing Brand", headline: "You've got solid foundations — now it's time to accelerate. A few targeted upgrades can speed up your growth.", color: "#7c3aed", emoji: "🚀" };
  if (score <= 9) return { bucket: "8-9", title: "The Digital Contender", headline: "You've got most of the digital basics in place. A couple of gaps are still costing you — let's show you which.", color: "#1a3fd4", emoji: "🏆" };
  return { bucket: "10", title: "The Digital Leader", headline: "Congratulations — you ticked every box. Your next gains come from optimising what you already have.", color: "#10b981", emoji: "👑" };
}

/** "No" answers as fixes, most important first (ties keep question order). */
export function rankGaps(answers: (boolean | null | undefined)[]): { index: number; fix: string; help: string; weight: number }[] {
  return QUIZ_QUESTIONS.map((q, index) => ({ index, fix: q.noFix, help: q.help, weight: q.weight }))
    .filter((g) => answers[g.index] === false)
    .sort((a, b) => b.weight - a.weight || a.index - b.index);
}

/** A checklist the visitor can keep (copy or download). Links are full URLs to real pages. */
export function quizMarkdown(answers: boolean[], links: Record<string, { name: string; href: string }>, site = "https://www.emmaforyou.online"): string {
  const score = answers.filter(Boolean).length;
  const r = bucketFor(score);
  const gaps = rankGaps(answers);
  const L = [`# My digital growth score: ${score}/10 (${r.title})`, "", r.headline, "", gaps.length ? `## Fixes, most important first (${gaps.length})` : "## No gaps found", ""];
  gaps.forEach((g) => { const l = links[g.help]; L.push(`- [ ] ${g.fix}${l ? ` (help: ${l.name}, ${site}${l.href})` : ""}`); });
  L.push("", "## My answers", "", ...QUIZ_QUESTIONS.map((q, i) => `- ${q.q} ${answers[i] === true ? "Yes" : answers[i] === false ? "No" : "Not answered"}`), "", `Free EmmaForYou growth quiz: ${site}/growth-quiz`);
  return L.join("\n") + "\n";
}

export const QUIZ_DRAFT_KEY = "efy_quiz_v1";
/** Private browser copy of the answers so far (no name or number). */
export function readQuizDraft(raw: string | null): boolean[] | null {
  try {
    const a = JSON.parse(raw ?? "null");
    return Array.isArray(a) && a.length <= QUIZ_QUESTIONS.length && a.every((x) => typeof x === "boolean") ? a : null;
  } catch { return null; }
}