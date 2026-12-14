/** Smart contract check: secret detection/redaction, severity sort, Markdown report (lib/contract-check.ts). */
import { contractMarkdown, findSecrets, redactSecrets, sortFindings } from "@/lib/contract-check";
const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const hex = "4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318";
const normal = `pragma solidity ^0.8.20;
contract Token {
  bytes32 public constant MINTER_ROLE = 0x${hex};
  bytes32 public merkleRoot = 0x${hex};
  bytes32 private constant TYPEHASH = keccak256("Permit(address owner)");
  string public name = "the quick brown fox";
}`;
t("ordinary Solidity hex constants are not flagged", findSecrets(normal).length === 0, findSecrets(normal));
const leaky = `// deploy
const PRIVATE_KEY = "0x${hex}";
const rpc = "https://mainnet.infura.io/v3/9aa3d95b3bc440fa88ea12eaa4456161";
ETHERSCAN_API_KEY=ABCDEFGHIJKLMNOPQRSTUVWXYZ123456
const mnemonic = "abandon ability able about above absent absorb abstract absurd abuse access accident";
-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASC
-----END PRIVATE KEY-----
contract X { function f() public {} }`;
const found = findSecrets(leaky);
t("finds key, RPC key, explorer key, phrase and PEM with line numbers", ["private key", "RPC or explorer API key", "API key", "recovery phrase", "PEM private key"].every((k) => found.some((f) => f.kind === k)) && found[0].line === 2, found);
const red = redactSecrets(leaky);
t("redaction removes every secret before the AI sees the code", !red.includes(hex) && !red.includes("9aa3d95b3bc440fa88ea12eaa4456161") && !red.includes("abandon ability") && !red.includes("MIIEvQ") && red.includes("contract X"), red);
t("redaction leaves normal contracts unchanged", redactSecrets(normal) === normal);
const f = (severity: string, title: string) => ({ severity, title, location: "A.f", description: "d", recommendation: "r" }) as never;
t("findings sorted critical → info", sortFindings([f("low", "L"), f("critical", "C"), f("info", "I"), f("high", "H")]).map((x: { title: string }) => x.title).join("") === "CHLI");
const md = contractMarkdown({ summary: "S", risk: "high", contracts: ["Vault"], compiler: "^0.8.20", findings: [f("medium", "M"), f("critical", "Reentrancy")], gas: [], good: ["Uses SafeERC20"], aiWritten: false }, "2026-12-14 10:00 UTC");
t("report: title, not-an-audit disclaimer, sorted findings", md.startsWith("# Smart contract check: high risk") && md.includes("It is not a security audit.") && md.indexOf("[CRITICAL] Reentrancy") < md.indexOf("[MEDIUM] M") && md.includes("pattern scan only"));
const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i).slice(0, 300)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`); process.exit(failed.length ? 1 : 0);
