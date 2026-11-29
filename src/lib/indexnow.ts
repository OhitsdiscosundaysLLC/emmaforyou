/** IndexNow key (public by design: it only proves this site may submit its own URLs). File: /6981b213f170b2484272dd3cd5aec338.txt */
export const INDEXNOW_KEY = "6981b213f170b2484272dd3cd5aec338";

/**
 * Tell IndexNow (Bing, Yandex, Seznam, Naver…; Bing also feeds Copilot and ChatGPT search) that pages changed.
 * Server-side, best effort: never throws, never blocks publishing. Only URLs on the canonical host are sent.
 */
export async function pingIndexNow(siteUrl: string, paths: string[]): Promise<number | null> {
  try {
    const base = siteUrl.replace(/\/+$/, "");
    const host = new URL(base).host;
    const urlList = [...new Set(paths)].filter((p) => p.startsWith("/")).slice(0, 10000).map((p) => `${base}${p}`);
    if (!urlList.length) return null;
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList }),
      signal: AbortSignal.timeout(8000),
    });
    return res.status;
  } catch { return null; }
}
