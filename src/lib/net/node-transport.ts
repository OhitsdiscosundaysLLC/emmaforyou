/**
 * Connection-level SSRF protection for the Node runtime (Vercel). `fetch` resolves DNS itself, so a hostname can
 * answer "public" to our check and "private" to the real connection (DNS rebinding). Node's http/https modules take
 * a `lookup` function that is used FOR THE CONNECTION ITSELF: every address it returns is checked here, so the
 * socket can only ever open to the address we approved.
 *
 * Returns a standard Response (manual redirects, body decompressed so the caller's byte cap applies to the real
 * decoded size). Only used where `node:https` exists and we are not on Cloudflare Workers (see safe-fetch.ts).
 */
import type { LookupAddress } from "node:dns";

export type AddressCheck = (ip: string) => boolean; // true = allowed
type Lookup = (host: string, cb: (err: Error | null, addrs: LookupAddress[]) => void) => void;

export class BlockedAddressError extends Error { constructor() { super("blocked-address"); this.name = "BlockedAddressError"; } }

export async function nodeFetch(
  url: URL,
  init: { method: string; headers?: Record<string, string>; signal: AbortSignal },
  allowed: AddressCheck,
  lookupImpl?: Lookup,
): Promise<Response> {
  const [http, https, dns, zlib, stream] = await Promise.all([
    import("node:http"), import("node:https"), import("node:dns"), import("node:zlib"), import("node:stream"),
  ]);
  const baseLookup: Lookup = lookupImpl ?? ((host, cb) => dns.lookup(host, { all: true, verbatim: true }, (e, a) => cb(e, a as LookupAddress[])));
  // Node calls this for the actual socket. Refuse if ANY answer is private (no cherry-picking a public one).
  const lookup = (host: string, opts: { all?: boolean } | number | undefined, cb: (...a: unknown[]) => void) => {
    baseLookup(host, (err, addrs) => {
      if (err) return cb(err);
      if (!addrs.length || addrs.some((a) => !allowed(a.address))) return cb(new BlockedAddressError());
      if (typeof opts === "object" && opts?.all) return cb(null, addrs);
      return cb(null, addrs[0].address, addrs[0].family);
    });
  };
  const mod = url.protocol === "https:" ? https : http;
  return await new Promise<Response>((resolve, reject) => {
    const req = mod.request(url, {
      method: init.method,
      headers: { "Accept-Encoding": "gzip, deflate, br", ...(init.headers ?? {}) },
      lookup: lookup as never,
      signal: init.signal,
      agent: false, // fresh connection: a pooled socket could have been opened for another host
    }, (res) => {
      const headers = new Headers();
      for (const [k, v] of Object.entries(res.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(", ") : String(v));
      const status = res.statusCode ?? 0;
      const noBody = init.method === "HEAD" || status === 204 || status === 304 || (status >= 100 && status < 200);
      if (noBody) { res.resume(); return resolve(new Response(null, { status, headers })); }
      const enc = (res.headers["content-encoding"] ?? "").toString().toLowerCase();
      // Decompress here so the caller's byte cap counts decoded bytes (a small gzip can't smuggle a huge body).
      const body = enc === "gzip" || enc === "x-gzip" ? res.pipe(zlib.createGunzip()) : enc === "deflate" ? res.pipe(zlib.createInflate()) : enc === "br" ? res.pipe(zlib.createBrotliDecompress()) : res;
      body.on("error", () => { /* surfaced to the reader as a stream error */ });
      headers.delete("content-length"); // like fetch: body is decoded, content-encoding header kept for callers that inspect it
      resolve(new Response(stream.Readable.toWeb(body) as unknown as ReadableStream, { status: status < 200 || status > 599 ? 502 : status, headers }));
    });
    req.on("error", reject);
    req.end();
  });
}
