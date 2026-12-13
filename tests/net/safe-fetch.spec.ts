/** Shared outbound-fetch guard (src/lib/net/safe-fetch.ts): success, failure, abuse and limit cases. */
import { hostIsPublic, isPrivateAddress, parseIpv6, publicUrl, safeFetch, transportName } from "@/lib/net/safe-fetch";
import { nodeFetch } from "@/lib/net/node-transport";
import http from "node:http";
import zlib from "node:zlib";

const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);

/* ---------- address rules */
for (const ok of ["example.com", "https://www.emmaforyou.online/pricing", "http://shop.co.uk", "sub.domain.ng/path?q=1", "https://a.example.com:443/"])
  t(`accepts ${ok}`, publicUrl(ok) !== null);
for (const bad of [
  "localhost", "http://localhost:3000", "127.0.0.1", "http://2130706433/", "http://0x7f.0.0.1/", "http://0177.0.0.1/", "http://[::1]/",
  "http://169.254.169.254/latest/meta-data", "foo.internal", "printer.local", "router.lan", "http://a.com:8080", "https://user:pw@a.com",
  "ftp://a.com", "file:///etc/passwd", "javascript:alert(1)", "intranet", "http://svc.corp", "http://x.test", "", "a".repeat(3000) + ".com",
  "http://metadata.google.internal/", "http://under_score.com",
]) t(`refuses ${bad.slice(0, 40)}`, publicUrl(bad) === null, publicUrl(bad)?.toString());
t("strips #fragment", publicUrl("https://a.com/x#y")?.toString() === "https://a.com/x");

/* ---------- private address classification */
for (const p of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "172.31.255.255", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "255.255.255.255", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:10.0.0.1", "garbage"])
  t(`private: ${p}`, isPrivateAddress(p));
for (const p of ["8.8.8.8", "104.16.0.1", "172.32.0.1", "100.128.0.1", "2606:4700:4700::1111", "2a00:1450::1"])
  t(`public: ${p}`, !isPrivateAddress(p));
// IPv6 in every textual form, including IPv4 wrapped inside IPv6
for (const p of ["::ffff:7f00:1", "::ffff:a9fe:a9fe", "0:0:0:0:0:0:0:1", "0000:0000:0000:0000:0000:0000:0000:0001", "::127.0.0.1", "::ffff:0:0",
  "2002:7f00:1::", "2002:a9fe:a9fe::1", "2002:c0a8:0101::", "2001:0:4136:e378::1", "64:ff9b::808:808", "64:ff9b:1::1", "fec0::1", "fe80::1%eth0",
  "[::1]", "FD00::1", "ff02::1", "100::1", "2001:db8::1", "1::2::3", "12345::1", "::ffff:999.1.1.1", "1.2.3", "1.2.3.4.5", "256.1.1.1", ""])
  t(`private/invalid: ${p || "(empty)"}`, isPrivateAddress(p));
for (const p of ["::ffff:8.8.8.8", "::ffff:808:808", "2002:808:808::1", "2001:4860:4860::8888", "2620:fe::fe"])
  t(`public v6: ${p}`, !isPrivateAddress(p));
t("parseIpv6 expands :: and embedded IPv4", JSON.stringify(parseIpv6("::ffff:127.0.0.1")) === JSON.stringify([0, 0, 0, 0, 0, 0xffff, 0x7f00, 1]));

/* ---------- fakes */
type Hop = { status: number; location?: string; body?: string; type?: string };
function fakeFetch(map: Record<string, Hop>, calls: string[]): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push(url);
    if (init?.redirect !== "manual") throw new Error("redirects must be manual");
    const h = map[url];
    if (!h) throw new TypeError("unreachable");
    const headers = new Headers({ "content-type": h.type ?? "text/html" });
    if (h.location) headers.set("location", h.location);
    return new Response(h.status >= 300 && h.status < 400 ? null : (h.body ?? "<html>ok</html>"), { status: h.status, headers });
  }) as typeof fetch;
}
const dns = (table: Record<string, string[] | null>) => async (host: string) => (host in table ? table[host] : ["93.184.216.34"]);

async function main() {
  // DNS answer pointing inside → blocked before any request.
  {
    const calls: string[] = [];
    const r = await safeFetch("https://evil-rebind.com/", { fetchImpl: fakeFetch({}, calls), resolve: dns({ "evil-rebind.com": ["127.0.0.1"] }) });
    t("host resolving to 127.0.0.1 is blocked with no request", r.error === "blocked" && calls.length === 0, { r, calls });
  }
  {
    const calls: string[] = [];
    const r = await safeFetch("https://v6.example.org/", { fetchImpl: fakeFetch({}, calls), resolve: dns({ "v6.example.org": ["2606:4700::1", "fd12::5"] }) });
    t("any private answer among several blocks", r.error === "blocked" && calls.length === 0);
  }
  // Redirect to the cloud metadata address → stopped at the hop.
  {
    const calls: string[] = [];
    const r = await safeFetch("https://public.com/", { fetchImpl: fakeFetch({ "https://public.com/": { status: 302, location: "http://169.254.169.254/latest/meta-data/" } }, calls), resolve: dns({}) });
    t("redirect to 169.254.169.254 is refused", r.error === "redirect-blocked" && calls.length === 1, { r, calls });
  }
  // Redirect to a name that resolves privately.
  {
    const calls: string[] = [];
    const r = await safeFetch("https://public.com/a", { fetchImpl: fakeFetch({ "https://public.com/a": { status: 301, location: "https://inner.attacker.com/" } }, calls), resolve: dns({ "inner.attacker.com": ["10.0.0.5"] }) });
    t("redirect to a privately-resolving host is refused", r.error === "redirect-blocked" && calls.length === 1);
  }
  // Redirect to localhost with a port.
  {
    const calls: string[] = [];
    const r = await safeFetch("https://public.com/b", { fetchImpl: fakeFetch({ "https://public.com/b": { status: 307, location: "http://localhost:5432/" } }, calls), resolve: dns({}) });
    t("redirect to localhost:5432 is refused", r.error === "redirect-blocked" && calls.length === 1);
  }
  // Redirect loop.
  {
    const calls: string[] = [];
    const r = await safeFetch("https://loop.com/1", { fetchImpl: fakeFetch({ "https://loop.com/1": { status: 302, location: "/2" }, "https://loop.com/2": { status: 302, location: "/1" } }, calls), resolve: dns({}) });
    t("redirect loop stops after 5 hops", r.error === "too-many-redirects" && calls.length === 6, { calls: calls.length, r: r.error });
  }
  // Normal chain: relative redirect, then 200.
  {
    const calls: string[] = [];
    const r = await safeFetch("http://site.com", { fetchImpl: fakeFetch({ "http://site.com/": { status: 301, location: "https://www.site.com/" }, "https://www.site.com/": { status: 200, body: "<html><title>Hi</title></html>" } }, calls), resolve: dns({}) });
    t("follows a public redirect chain and returns the final page", r.ok && r.status === 200 && r.redirects === 1 && r.url.toString() === "https://www.site.com/" && r.body.includes("<title>Hi</title>"), r);
  }
  // Byte cap.
  {
    const big = "x".repeat(50_000);
    const r = await safeFetch("https://big.com/", { maxBytes: 1000, fetchImpl: fakeFetch({ "https://big.com/": { status: 200, body: big } }, []), resolve: dns({}) });
    t("body is capped and marked truncated", r.body.length === 1000 && r.truncated, { len: r.body.length, truncated: r.truncated });
  }
  // HEAD returns no body.
  {
    const r = await safeFetch("https://h.com/", { method: "HEAD", fetchImpl: fakeFetch({ "https://h.com/": { status: 200, body: "abc" } }, []), resolve: dns({}) });
    t("HEAD returns status without body", r.ok && r.body === "");
  }
  // Errors.
  {
    const r = await safeFetch("https://down.com/", { fetchImpl: fakeFetch({}, []), resolve: dns({}) });
    t("network failure → unreachable, never throws", r.error === "unreachable" && !r.ok);
  }
  {
    const slow = (async (_u: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_, rej) => {
      init?.signal?.addEventListener("abort", () => rej(Object.assign(new Error("aborted"), { name: "TimeoutError" })));
    })) as typeof fetch;
    const keepAlive = setTimeout(() => {}, 5000); // AbortSignal.timeout timers don't hold the process open
    const r = await safeFetch("https://slow.com/", { timeoutMs: 100, fetchImpl: slow, resolve: dns({}) });
    clearTimeout(keepAlive);
    t("timeout → timeout error", r.error === "timeout", r.error);
  }
  {
    const calls: string[] = [];
    const r = await safeFetch("http://127.0.0.1/", { fetchImpl: fakeFetch({}, calls), resolve: dns({}) });
    t("IP literal blocked before DNS or request", r.error === "blocked" && calls.length === 0);
  }
  // A failed DNS lookup doesn't block (the request fails on its own if the name is bad); a private answer always does.
  t("failed DNS lookup is not treated as private", await hostIsPublic("lookup-failed.com", async () => null));
  t("private DNS answer is refused", !(await hostIsPublic("cached-private.com", async () => ["192.168.0.10"])));
  t("cached verdict is reused", !(await hostIsPublic("cached-private.com", async () => ["8.8.8.8"])));


  /* ---------- connection level (Node transport) and compression, against a real local server */
  t("tests run on the pinned Node transport", transportName() === "node-pinned");
  const big = zlib.gzipSync(Buffer.alloc(30_000_000, 97)); // 30 MB of "a" → ~30 KB gzip
  let hits = 0;
  const server = http.createServer((req, res) => {
    hits++;
    if (req.url === "/bomb") { res.writeHead(200, { "content-type": "text/html", "content-encoding": "gzip" }); res.end(big); return; }
    res.writeHead(200, { "content-type": "text/html" }); res.end("<html>hello</html>");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const port = (server.address() as { port: number }).port;
  const to127 = (_h: string, cb: (e: Error | null, a: { address: string; family: number }[]) => void) => cb(null, [{ address: "127.0.0.1", family: 4 }]);
  const sig = () => AbortSignal.timeout(10_000);
  const keep = setInterval(() => {}, 1000);
  {
    // DNS rebinding: the pre-check said "public", but the CONNECTION lookup returns 127.0.0.1 → refused, nothing sent.
    let err = "";
    try { await nodeFetch(new URL(`http://rebind.attacker-example.com:${port}/`), { method: "GET", signal: sig() }, (ip) => !isPrivateAddress(ip), to127); } catch (e) { err = (e as Error).name; }
    t("connection-level: socket to a rebound private address is refused before any request", err === "BlockedAddressError" && hits === 0, { err, hits });
  }
  {
    const r = await nodeFetch(new URL(`http://allowed.example.com:${port}/`), { method: "GET", signal: sig() }, () => true, to127);
    t("connection-level: same path works when the address is allowed (lookup hook really used)", r.status === 200 && (await r.text()).includes("hello") && hits === 1);
  }
  {
    // A mixed answer (public + private) is refused too: no cherry-picking.
    let err = "";
    const mixed = (_h: string, cb: (e: Error | null, a: { address: string; family: number }[]) => void) => cb(null, [{ address: "93.184.216.34", family: 4 }, { address: "10.0.0.1", family: 4 }]);
    try { await nodeFetch(new URL(`http://mixed.example.com:${port}/`), { method: "GET", signal: sig() }, (ip) => !isPrivateAddress(ip), mixed); } catch (e) { err = (e as Error).name; }
    t("connection-level: mixed public/private answer refused", err === "BlockedAddressError");
  }
  // Compression can't bypass the byte cap — Node transport…
  for (const [label, impl] of [
    ["node transport", ((u: RequestInfo | URL, init?: RequestInit) => nodeFetch(new URL(String(u).replace("https://bomb.example.org", `http://127.0.0.1:${port}`)), { method: "GET", signal: init!.signal! }, () => true)) as unknown as typeof fetch],
    ["platform fetch", ((u: RequestInfo | URL, init?: RequestInit) => fetch(String(u).replace("https://bomb.example.org", `http://127.0.0.1:${port}`), init)) as typeof fetch],
  ] as const) {
    const t0 = Date.now();
    const r = await safeFetch("https://bomb.example.org/bomb", { maxBytes: 200_000, fetchImpl: impl, resolve: async () => ["93.184.216.34"] });
    t(`gzip bomb (${label}): decoded body capped at 200 KB`, r.ok && r.body.length === 200_000 && r.truncated && Date.now() - t0 < 5000, { len: r.body.length, ms: Date.now() - t0, err: r.error });
  }
  // Error codes are fixed strings: no addresses or internal details.
  {
    const r = await safeFetch("https://nowhere.example.net/", { fetchImpl: (async () => { throw new Error("connect ECONNREFUSED 10.1.2.3:443"); }) as unknown as typeof fetch, resolve: async () => ["93.184.216.34"] });
    t("errors don't leak internal details", r.error === "unreachable" && !JSON.stringify(r).includes("10.1.2.3"));
  }
  clearInterval(keep);
  server.close();

  for (const [n, ok, info] of R) if (!ok) console.log("FAIL", n, JSON.stringify(info ?? null)?.slice(0, 300));
  console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
  if (R.some((r) => !r[1])) process.exit(1);
}
main();
