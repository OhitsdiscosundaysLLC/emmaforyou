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
 * Connection-level protection (DNS rebinding): on Node (Vercel) requests go through `node-transport.ts`, whose
 * DNS lookup is the one used for the socket itself and refuses private addresses — the address checked is the
 * address connected to. On Cloudflare Workers (Lovable) there is no such hook: the DoH pre-check, ports 80/443 only
 * and the platform's own isolation from private networks are the protection (documented limitation,
 * docs/repository-decisions.md).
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

/** Parse an IPv6 address (any valid textual form, incl. embedded IPv4 and %zone) into 8 hextets; null if invalid. */
export function parseIpv6(raw: string): number[] | null {
  let v = raw.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const zone = v.indexOf("%"); if (zone >= 0) v = v.slice(0, zone);
  if (!v.includes(":")) return null;
  const v4 = v.match(/^(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) {
    const p = v4[2].split(".").map(Number);
    if (p.some((n) => !Number.isInteger(n) || n > 255)) return null;
    v = `${v4[1]}${((p[0] << 8) | p[1]).toString(16)}:${((p[2] << 8) | p[3]).toString(16)}`;
  }
  const halves = v.split("::");
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(":") : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const fill = 8 - head.length - tail.length;
  if ((halves.length === 1 && fill !== 0) || fill < 0) return null;
  const all = [...head, ...Array(halves.length === 2 ? fill : 0).fill("0"), ...tail];
  if (all.length !== 8 || all.some((h) => !/^[0-9a-f]{1,4}$/.test(h))) return null;
  return all.map((h) => parseInt(h, 16));
}

function v4Private(p: number[]): boolean {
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

/** True for any address a public website should never resolve to. Unparseable input counts as private (refused). */
export function isPrivateAddress(ip: string): boolean {
  const v = ip.trim();
  if (v.includes(":")) {
    const h = parseIpv6(v);
    if (!h) return true;
    const embedded = (hi: number, lo: number) => v4Private([hi >> 8, hi & 255, lo >> 8, lo & 255]);
    if (h.every((x) => x === 0)) return true; // ::
    if (h.slice(0, 7).every((x) => x === 0) && h[7] === 1) return true; // ::1
    if (h.slice(0, 5).every((x) => x === 0) && h[5] === 0xffff) return embedded(h[6], h[7]); // ::ffff:a.b.c.d (mapped)
    if (h.slice(0, 6).every((x) => x === 0)) return true; // ::a.b.c.d (deprecated IPv4-compatible) — never public
    if (h[0] === 0x64 && h[1] === 0xff9b) return true; // 64:ff9b::/96 and /48 NAT64 — can reach any IPv4
    if (h[0] === 0x2002) return embedded(h[1], h[2]); // 6to4 wraps an IPv4 address
    if (h[0] === 0x2001 && h[1] === 0) return true; // Teredo
    if (h[0] === 0x2001 && h[1] === 0xdb8) return true; // documentation
    if (h[0] === 0x100 && h[1] === 0 && h[2] === 0 && h[3] === 0) return true; // discard
    if ((h[0] & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((h[0] & 0xffc0) === 0xfe80 || (h[0] & 0xffc0) === 0xfec0) return true; // link-local, old site-local
    if ((h[0] & 0xff00) === 0xff00) return true; // multicast
    return false;
  }
  const p = v.split(".").map((n) => (/^\d{1,3}$/.test(n) ? Number(n) : NaN));
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n) || n > 255)) return true;
  return v4Private(p);
}

type Resolver = (host: string) => Promise<string[] | null>;

/** A/AAAA lookup over DNS-over-HTTPS (free public resolvers: Cloudflare, then Google as fallback).
 * null = no resolver answered (not "no records"). */
const DOH = ["https://cloudflare-dns.com/dns-query", "https://dns.google/resolve"];
export const dohResolve: Resolver = async (host) => {
  for (const base of DOH) {
    try {
      const out: string[] = [];
      for (const type of ["A", "AAAA"]) {
        const res = await fetch(`${base}?name=${encodeURIComponent(host)}&type=${type}`, {
          headers: { Accept: "application/dns-json" }, signal: AbortSignal.timeout(2500),
        });
        if (!res.ok) throw new Error("doh");
        const j = (await res.json()) as { Status?: number; Answer?: { type: number; data: string }[] };
        for (const a of j.Answer ?? []) if (a.type === 1 || a.type === 28) out.push(a.data);
      }
      return out;
    } catch { /* try the next resolver */ }
  }
  return null;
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

const onWorkers = () => typeof navigator !== "undefined" && (navigator as { userAgent?: string }).userAgent === "Cloudflare-Workers";
const onNode = () => typeof process !== "undefined" && !!process.versions?.node && !onWorkers();

/** Which transport a request will use (reported in tests and the decision record). */
export function transportName(): "node-pinned" | "fetch" { return onNode() ? "node-pinned" : "fetch"; }

/**
 * ONE request, no redirect following, through the safest transport available. Callers that run their own
 * redirect loop (store audit, inspiration crawler) must use this instead of `fetch`. Throws on refusal
 * (BlockedAddressError) or network failure, like fetch.
 */
export async function guardedFetch(url: URL, init: { method?: string; headers?: Record<string, string>; signal: AbortSignal }, fetchImpl?: typeof fetch): Promise<Response> {
  if (!fetchImpl && onNode()) {
    const { nodeFetch } = await import("./node-transport");
    return nodeFetch(url, { method: init.method ?? "GET", headers: init.headers, signal: init.signal }, (ip) => !isPrivateAddress(ip));
  }
  return (fetchImpl ?? fetch)(url.toString(), { method: init.method ?? "GET", redirect: "manual", signal: init.signal, headers: init.headers });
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
      const res: Response = await guardedFetch(current, { method: opts.method ?? "GET", signal, headers: opts.headers }, opts.fetchImpl);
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
    const name = e instanceof Error ? e.name : "";
    // Messages never include addresses or internal details: callers only see these fixed codes.
    return fail(current, name === "BlockedAddressError" ? (hops ? "redirect-blocked" : "blocked") : name === "TimeoutError" || name === "AbortError" ? "timeout" : "unreachable", 0, hops);
  }
}
