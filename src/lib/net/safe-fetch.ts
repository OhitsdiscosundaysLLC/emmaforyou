/**
 * Shared outbound-fetch guard for every server feature that requests a URL a visitor typed
 * (website audit, store audit, community link previews, inspiration crawler).
 *
 * Rules (tested in tests/net/safe-fetch.spec.ts):
 * - http/https only, no credentials in the URL, ports 80/443 only.
 * - Hostnames only (no IP literals), no single-label or internal names (localhost, .local, .internal …).
 * - The hostname must not resolve to a private, loopback, link-local, CGNAT, multicast or reserved
 *   address (checked over DNS-over-HTTPS so it works on Vercel/Node and Cloudflare Workers alike).
 * - Redirects are followed by hand, at most 5 hops, and every hop passes the same checks.
 * - Every request has a timeout; response bodies are read up to a byte cap and then cancelled.
 *
 * Residual risk (documented in docs/repository-decisions.md): the DNS answer is checked just before
 * the request, but the platform resolves again for the request itself (rebinding window). Neither
 * Vercel functions nor Workers can reach a private network, so the check is defence in depth.
 */

const BLOCKED_SUFFIX = /(^|\.)(localhost|local|internal|intranet|lan|home|corp|private|test|invalid|example|localdomain|arpa)$/;

/** Parse and validate a visitor-supplied address. Returns null when it may not be fetched. */
export function publicUrl(raw: string): URL | null {
  try {
    const s = raw.trim();
    if (!s || s.length > 2048) return null;
    const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    if (u.port && !["80", "443"].includes(u.port)) return null;
    const h = u.hostname.toLowerCase().replace(/\.$/, "");
    if (!h.includes(".") || h.includes(":") || h.startsWith("[") || isIpLiteral(h) || BLOCKED_SUFFIX.test(h)) return null;
    if (!/^[a-z0-9.-]+$/.test(h) || h.split(".").some((l) => !l || l.length > 63)) return null;
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

/** Dotted, decimal, octal or hex forms all count as IP literals (e.g. 2130706433, 0x7f.1). */
function isIpLiteral(h: string): boolean {
  if (/^[\d.]+$/.test(h)) return true;
  return h.split(".").every((p) => /^(0x[0-9a-f]+|0[0-7]*|\d+)$/i.test(p));
}

/** True for any address a public website should never resolve to. */
export function isPrivateAddress(ip: string): boolean {
  const v = ip.trim().toLowerCase();
  if (v.includes(":")) {
    if (v === "::" || v === "::1") return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    const first = parseInt(v.split(":")[0] || "0", 16);
    if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((first & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    if (v.startsWith("64:ff9b:") || v.startsWith("2001:db8") || v.startsWith("100::")) return true;
    return false;
  }
  const p = v.split(".").map((n) => Number(n));
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true; // unparseable: refuse
  const [a, b] = p;
  return (
    a === 0 || a === 10 || a === 127 || a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) || // CGNAT
    (a === 169 && b === 254) || // link-local / cloud metadata
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)) || (a === 198 && b === 51) || (a === 203 && b === 0)
  );
}

type Resolver = (host: string) => Promise<string[] | null>;

/** A/AAAA lookup over DNS-over-HTTPS. null = the lookup itself failed (not "no records"). */
export const dohResolve: Resolver = async (host) => {
  try {
    const out: string[] = [];
    for (const type of ["A", "AAAA"]) {
      const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`, {
        headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) return null;
      const j = (await res.json()) as { Answer?: { type: number; data: string }[] };
      for (const a of j.Answer ?? []) if (a.type === 1 || a.type === 28) out.push(a.data);
    }
    return out;
  } catch {
    return null;
  }
};

const dnsCache = new Map<string, { ok: boolean; at: number }>();
/** Refuses hosts whose DNS answers include a private address. A failed lookup is allowed through
 * (the request will fail on its own if the name doesn't exist); a private answer never is. */
export async function hostIsPublic(host: string, resolve: Resolver = dohResolve): Promise<boolean> {
  const hit = dnsCache.get(host);
  if (hit && Date.now() - hit.at < 60_000) return hit.ok;
  const ips = await resolve(host);
  const ok = ips === null ? true : !ips.some(isPrivateAddress);
  if (dnsCache.size > 500) dnsCache.clear();
  dnsCache.set(host, { ok, at: Date.now() });
  return ok;
}

export interface SafeFetchOptions {
  method?: "GET" | "HEAD";
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  headers?: Record<string, string>;
  /** Test seams. */
  fetchImpl?: typeof fetch;
  resolve?: Resolver;
}
export interface SafeFetchResult {
  ok: boolean;
  status: number;
  url: URL; // final URL after redirects
  headers: Headers | null;
  body: string;
  truncated: boolean;
  redirects: number;
  ms: number;
  error?: "blocked" | "redirect-blocked" | "too-many-redirects" | "timeout" | "unreachable";
}

/** Fetch a visitor-supplied URL with every rule above applied. Never throws. */
export async function safeFetch(input: string | URL, opts: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const t0 = Date.now();
  const doFetch = opts.fetchImpl ?? fetch;
  const resolve = opts.resolve ?? dohResolve;
  const max = opts.maxRedirects ?? 5;
  const fail = (url: URL, error: SafeFetchResult["error"], status = 0, redirects = 0): SafeFetchResult =>
    ({ ok: false, status, url, headers: null, body: "", truncated: false, redirects, ms: Date.now() - t0, error });

  const first = publicUrl(typeof input === "string" ? input : input.toString());
  if (!first || !(await hostIsPublic(first.hostname, resolve))) return fail(first ?? new URL("https://invalid.invalid/"), "blocked");
  let current: URL = first;

  const signal = AbortSignal.timeout(opts.timeoutMs ?? 12_000);
  let hops = 0;
  try {
    for (;;) {
      const res: Response = await doFetch(current.toString(), { method: opts.method ?? "GET", redirect: "manual", signal, headers: opts.headers });
      const loc: string | null = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!loc) {
        let body = ""; let truncated = false;
        if ((opts.method ?? "GET") === "GET" && res.body) {
          const cap = opts.maxBytes ?? 2_000_000;
          const reader = res.body.getReader(); const dec = new TextDecoder(); let size = 0;
          for (;;) {
            const { done, value } = await reader.read();
            if (done || !value) break;
            const room = cap - size;
            if (value.length > room) { body += dec.decode(value.subarray(0, room), { stream: true }); truncated = true; break; }
            size += value.length; body += dec.decode(value, { stream: true });
          }
          body += dec.decode();
          try { await reader.cancel(); } catch { /* finished */ }
        }
        return { ok: res.ok, status: res.status, url: current, headers: res.headers, body, truncated, redirects: hops, ms: Date.now() - t0 };
      }
      try { await res.body?.cancel(); } catch { /* ignore */ }
      if (++hops > max) return fail(current, "too-many-redirects", res.status, hops);
      const base: URL = current;
      const next: URL | null = (() => { try { return publicUrl(new URL(loc, base).toString()); } catch { return null; } })();
      if (!next || !(await hostIsPublic(next.hostname, resolve))) return fail(current, "redirect-blocked", res.status, hops);
      current = next;
    }
  } catch (e) {
    return fail(current, e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "unreachable", 0, hops);
  }
}
