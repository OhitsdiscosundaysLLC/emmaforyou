/** Goal planner checklist export with ticks and notes (lib/goal-calendar.ts planMarkdown). */
import { planMarkdown } from "@/lib/goal-calendar";
import { fallbackPlan } from "@/lib/goal-plan";
const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const plan = fallbackPlan({ role: "Freelancer", goal: "Get 10 paying clients", why: "", now: "", hours: "5–10 hours a week", obstacle: "Not enough time", startDate: "" } as never);
const md = planMarkdown(plan, ["1-0", "2-1"], { 1: "Sent 5 DMs\nGot 2 replies" }, "Get 10 paying clients");
t("heading, goal and progress", md.startsWith(`# ${plan.headline}`) && md.includes("Goal: Get 10 paying clients") && /Progress: 2\/\d+ actions done/.test(md));
t("12 weeks with ticked actions", (md.match(/^### Week \d+/gm) ?? []).length === plan.weeks.length && md.includes(`- [x] ${plan.weeks[0].actions[0]}`) && md.includes(`- [ ] ${plan.weeks[0].actions[1] ?? plan.weeks[1].actions[0]}`));
t("notes appear under their week on one line", md.includes("Notes: Sent 5 DMs / Got 2 replies") && md.indexOf("Notes: Sent") < md.indexOf("### Week 2"));
t("habits and risks included", md.includes("## Weekly habits") && md.includes("## When things get in the way"));
const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`); process.exit(failed.length ? 1 : 0);
