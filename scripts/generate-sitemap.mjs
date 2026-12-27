/**
 * MANUAL SNAPSHOT TOOL ONLY — not part of the build any more.
 *
 * The live sitemap is dynamic: vercel.json rewrites /sitemap.xml to the
 * backend's /sitemap.xml, which is generated from the current products and
 * blog posts on every fetch (the old prebuild snapshot went stale between
 * deploys — new blog posts were missing until the next deploy). Tradeoff:
 * a backend cold start can delay that fetch; the backend sends cache
 * headers so repeat fetches are served from cache.
 *
 * Run `npm run sitemap:snapshot` only to inspect/save a point-in-time copy.
 * Do NOT commit or deploy the public/sitemap.xml it writes: a static file
 * at that path shadows the Vercel rewrite and brings back the stale
 * snapshot. Delete it again after inspecting.
 *
 * Env (all optional):  SITEMAP_SOURCE_URL  where to fetch the server's sitemap   (default: production API)
 *                      SITE_URL            the public address, no trailing slash (default: https://infinitycraftspace.com)
 */
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const SITE = (process.env.SITE_URL || "https://infinitycraftspace.com").replace(/\/+$/, "");
const SOURCE = process.env.SITEMAP_SOURCE_URL || "https://infinity-craft-space-backend.onrender.com/sitemap.xml";
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "sitemap.xml");
const MIN_URLS = 6; // the old hand-written file had 5

const log = (m) => console.log(`[sitemap] ${m}`);

/** Pure: point every <loc> at the canonical address and check the result is a usable sitemap. */
export function normalise(xml, site = SITE) {
  if (!/<urlset[\s>]/.test(xml)) throw new Error("not a sitemap (no <urlset>)");
  const host = new URL(site).host.replace(/^www\./, "");
  const fixed = xml.replace(/<loc>\s*([^<]+?)\s*<\/loc>/g, (_, loc) => {
    const u = new URL(loc.replace(/&amp;/g, "&"));
    if (u.host.replace(/^www\./, "") !== host) throw new Error(`unexpected host in sitemap: ${u.host}`);
    return `<loc>${site}${u.pathname}${u.search.replace(/&/g, "&amp;")}</loc>`;
  });
  const count = (fixed.match(/<url>/g) || []).length;
  if (count < MIN_URLS) throw new Error(`only ${count} URLs — refusing to write the snapshot`);
  return { xml: fixed, count };
}

async function fetchWithRetry() {
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      // The API only answers browsers' requests, which always carry an Origin header; send the site's own.
      const res = await fetch(SOURCE, { headers: { Origin: SITE, "User-Agent": "sitemap-build" }, signal: AbortSignal.timeout(75_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      last = e;
      log(`attempt ${attempt} failed: ${e.message}`);
      if (attempt < 3) await new Promise((r) => setTimeout(r, 4000)); // a sleeping free-tier server needs a moment
    }
  }
  throw last;
}

async function main() {
  if (process.env.SKIP_SITEMAP === "1") return log("skipped (SKIP_SITEMAP=1)");
  try {
    const { xml, count } = normalise(await fetchWithRetry());
    const old = await readFile(OUT, "utf8").catch(() => "");
    if (old === xml) return log(`already up to date (${count} URLs)`);
    await writeFile(OUT, xml);
    log(`wrote ${count} URLs to public/sitemap.xml — inspection only, do not commit/deploy it (it would shadow the dynamic rewrite)`);
  } catch (e) {
    log(`snapshot not written (${e.message})`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
