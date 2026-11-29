import { legacyRedirect } from "../../src/lib/host-redirect";
const cases: [string, string, string, string | null][] = [
  ["emmaforyou.lovable.app", "/ai-receptionist", "", "https://www.emmaforyou.online/ai-receptionist"],
  ["emmaforyou.lovable.app", "/", "?utm_source=x", "https://www.emmaforyou.online/?utm_source=x"],
  ["EMMAFORYOU.LOVABLE.APP:443", "/blog/x", "", "https://www.emmaforyou.online/blog/x"],
  ["id-preview--b4e9ba91-1679-48df-bde5-b0eb46ce99f8.lovable.app", "/", "", null],
  ["www.emmaforyou.online", "/", "", null],
  ["emmaforyou.vercel.app", "/", "", null],
  ["localhost:3000", "/", "", null],
];
let ok = 0;
for (const [h, p, q, want] of cases) { const got = legacyRedirect(h, p, q); if (got === want) ok++; else console.log("FAIL", h, p, got, want); }
console.log(`${ok}/${cases.length} passed`);
