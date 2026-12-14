/** Store platform detection must use technical markers, never a platform name in the page's text (lib/ecom/platforms.ts). */
import { detectPlatform } from "@/lib/ecom/platforms";
const R: [string, boolean, unknown?][] = [];
const t = (n: string, ok: boolean, info?: unknown) => R.push([n, ok, info]);
const u = new URL("https://www.agency-test.com/");
const id = (html: string, headers: Record<string, string> = {}, url = u) => detectPlatform(url, html, headers).adapter.id;

// The bug found on 14 Dec 2026: an agency homepage that lists platforms in its copy was labelled WooCommerce.
const copy = `<html><body><h2>We build Shopify, WooCommerce, BigCommerce, Squarespace, PrestaShop, Shopware, Ecwid and commercetools stores</h2>
<script>window.__STATE__={"services":["WooCommerce stores","BigCommerce","Squarespace sites","Ecwid","Shopware","prestashop"]}</script></body></html>`;
t("marketing copy that names platforms isn't detected as any of them", id(copy) === "custom", id(copy));

const cases: [string, string][] = [
  ["shopify", '<link href="//cdn.shopify.com/s/files/1/theme.css">'],
  ["woocommerce", '<link rel="stylesheet" href="/wp-content/plugins/woocommerce/assets/css/woocommerce.css">'],
  ["woocommerce", '<body class="home woocommerce-page woocommerce-js">'],
  ["woocommerce", "<script>var wc_add_to_cart_params = {};</script>"],
  ["bigcommerce", '<script src="https://cdn11.bigcommerce.com/s-abc/stencil/x.js"></script>'],
  ["squarespace", '<img src="https://images.squarespace-cdn.com/x"><link href="https://static1.squarespace.com/static/x.css">'],
  ["prestashop", "<script>var prestashop = {\"cart\":{}};</script>"],
  ["shopware", '<div class="cms-page sw-cms-section"></div><script src="/bundles/storefront/storefront/js/storefront.js"></script>'],
  ["ecwid", '<script src="https://app.ecwid.com/script.js?123"></script>'],
  ["wix", '<img src="https://static.wixstatic.com/media/x.jpg">'],
];
for (const [want, html] of cases) t(`detects ${want} from its own code`, id(html) === want, { got: id(html), html });
t("Shopify detected from headers alone", id("<html></html>", { "x-shopify-stage": "production" }) === "shopify");
t("Amazon from the address", id("<html></html>", {}, new URL("https://www.amazon.co.uk/dp/B000000000")) === "amazon");
t("signals describe what was found", detectPlatform(u, cases[1][1], {}).signals[0].startsWith("page code contains"), detectPlatform(u, cases[1][1], {}).signals);

const failed = R.filter(([, o]) => !o);
for (const [n, o, i] of R) console.log(`${o ? "PASS" : "FAIL"} ${n}${!o && i !== undefined ? ` :: ${JSON.stringify(i)}` : ""}`);
console.log(`\n${R.length - failed.length}/${R.length} passed`);
process.exit(failed.length ? 1 : 0);
