/**
 * "Continue your project": the prototype builder keeps the visitor's latest project (current build, up to 6 earlier
 * versions and the brand inputs) in this browser only. Nothing here is sent anywhere; the signed HTML is what the
 * server needs to accept a refinement, so a visitor can come back tomorrow and keep improving the same prototype.
 */
export const PROJECT_KEY = "efy_proto_project_v1";
const MAX_AGE = 30 * 24 * 3600 * 1000;
const MAX_CHARS = 3_500_000; // stay well inside the ~5 MB localStorage quota

export interface SavedVersion { kind: "app" | "website"; html: string; sig: string; prompt: string; label: string; plan?: unknown; pages?: string[]; style?: string }
export interface SavedProject {
  v: 1; savedAt: number; current: number; versions: SavedVersion[];
  inputs: { kind: "app" | "website"; prompt: string; business: string; color: string; colorSet: boolean; logo: string; showcase: string | null };
}

const isVersion = (x: unknown): x is SavedVersion => {
  const o = x as SavedVersion;
  return !!o && (o.kind === "app" || o.kind === "website") && typeof o.html === "string" && /^[a-f0-9]{64}$/.test(o.sig ?? "") && typeof o.prompt === "string";
};

export function loadProject(): SavedProject | null {
  try {
    const raw = localStorage.getItem(PROJECT_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as SavedProject;
    if (p?.v !== 1 || !Array.isArray(p.versions) || !p.versions.length || !p.versions.every(isVersion)) return null;
    if (Date.now() - p.savedAt > MAX_AGE) { localStorage.removeItem(PROJECT_KEY); return null; }
    p.current = Math.min(Math.max(0, p.current | 0), p.versions.length - 1);
    return p;
  } catch { return null; }
}

/** Save, dropping the oldest versions (then the logo) until it fits. Returns false if the browser refused. */
export function saveProject(p: Omit<SavedProject, "v" | "savedAt">): boolean {
  let versions = p.versions.slice(-7);
  let current = Math.min(p.current - (p.versions.length - versions.length), versions.length - 1);
  let inputs = p.inputs;
  for (let i = 0; i < 10; i++) {
    const json = JSON.stringify({ v: 1, savedAt: Date.now(), current: Math.max(0, current), versions, inputs });
    if (json.length <= MAX_CHARS) {
      try { localStorage.setItem(PROJECT_KEY, json); return true; } catch { /* quota: shrink below */ }
    }
    if (versions.length > 1 && current > 0) { versions = versions.slice(1); current -= 1; }
    else if (inputs.logo) inputs = { ...inputs, logo: "" };
    else return false;
  }
  return false;
}

export function clearProject() { try { localStorage.removeItem(PROJECT_KEY); } catch { /* ignore */ } }
