/**
 * App feature planner logic (pure; tests in tests/tools/app-planner.spec.ts). Features are the planner's own building
 * blocks; the visitor decides which belong in version 1. Everything stays in the browser (efy_app_planner_v2) until
 * they choose to send it.
 */
export type Phase = "v1" | "later";
export interface PlannerState { sel: string[]; phase: Record<string, Phase>; idea: string }
export const PLANNER_KEY = "efy_app_planner_v2";
export const LEGACY_KEY = "efy_app_planner";
export const HANDOFF_KEY = "efy_proto_handoff"; // sessionStorage → prototype builder (kept out of URLs and analytics)

export const phaseOf = (s: PlannerState, item: string, essential: Set<string>): Phase => s.phase[item] ?? (essential.has(item) ? "v1" : "later");

export function readPlanner(raw: string | null, legacy: string | null, all: string[]): PlannerState {
  const ok = new Set(all);
  try {
    const v = JSON.parse(raw ?? "null");
    if (v && Array.isArray(v.sel)) {
      const phase: Record<string, Phase> = {};
      for (const [k, p] of Object.entries(v.phase ?? {})) if (ok.has(k) && (p === "v1" || p === "later")) phase[k] = p;
      return { sel: v.sel.filter((x: unknown) => typeof x === "string" && ok.has(x)), phase, idea: typeof v.idea === "string" ? v.idea.slice(0, 600) : "" };
    }
  } catch { /* fall through */ }
  try { const l = JSON.parse(legacy ?? "null"); if (Array.isArray(l)) return { sel: l.filter((x) => ok.has(x)), phase: {}, idea: "" }; } catch { /* ignore */ }
  return { sel: [], phase: {}, idea: "" };
}

export function sizeOf(n: number): string { return n === 0 ? "—" : n <= 10 ? "Small" : n <= 22 ? "Medium" : "Large"; }

export function plannerMarkdown(s: PlannerState, groups: { name: string; items: string[] }[], essential: Set<string>): string {
  const pick = (ph: Phase) => groups.map((g) => ({ g: g.name, items: g.items.filter((i) => s.sel.includes(i) && phaseOf(s, i, essential) === ph) })).filter((x) => x.items.length);
  const v1 = pick("v1"); const later = pick("later");
  const n1 = v1.reduce((a, x) => a + x.items.length, 0); const n2 = later.reduce((a, x) => a + x.items.length, 0);
  const L = ["# App feature plan", ""];
  if (s.idea.trim()) L.push(`**The app:** ${s.idea.trim()}`, "");
  L.push(`${s.sel.length} features: ${n1} in version 1 (${sizeOf(n1).toLowerCase()} first version), ${n2} later.`, "", "## Version 1", "");
  if (!v1.length) L.push("- (nothing yet)");
  for (const x of v1) L.push(`**${x.g}**`, ...x.items.map((i) => `- [ ] ${i}`), "");
  L.push("## Later", "");
  if (!later.length) L.push("- (nothing yet)");
  for (const x of later) L.push(`**${x.g}**`, ...x.items.map((i) => `- [ ] ${i}`), "");
  L.push("", "Made with the free EmmaForYou app feature planner: https://www.emmaforyou.online/solutions/app-planner");
  return L.join("\n") + "\n";
}

/** A short brief for the prototype builder (its prompt is capped at 500 characters). */
export function prototypeBrief(s: PlannerState, essential: Set<string>): string {
  const v1 = s.sel.filter((i) => phaseOf(s, i, essential) === "v1");
  const base = s.idea.trim() || "A business app";
  let out = `${base}. Version 1 needs: ${v1.join("; ")}.`;
  if (out.length > 500) out = `${out.slice(0, 497).replace(/[;,]?\s*\S*$/, "")}…`;
  return out;
}
