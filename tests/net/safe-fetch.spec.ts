/** Shared outbound-fetch guard (src/lib/net/safe-fetch.ts): success, failure, abuse and limit cases. */
import { hostIsPublic, isPrivateAddress, publicUrl, safeFetch } from "@/lib/net/safe-fetch";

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

  for (const [n, ok, info] of R) if (!ok) console.log("FAIL", n, JSON.stringify(info ?? null)?.slice(0, 300));
  console.log(`${R.filter((r) => r[1]).length}/${R.length} passed`);
  if (R.some((r) => !r[1])) process.exit(1);
}
main();
