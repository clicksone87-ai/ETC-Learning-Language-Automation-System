// Web extraction: reads the main text of a page when a search result's snippet is too short to judge.
// Readers are tried in order; each has a monthly call cap below its free allowance (api_usage table).
import { confirmedFree, publicEndpoint, safeGet } from "./adapters.ts";
import type { DB } from "./db.ts";
import { canonical, type Item } from "./intent.ts";

const env = process.env;
const json = async (r: Response) => {
  if (!r.ok) throw Error("HTTP " + r.status);
  return (await r.json()) as any;
};
const opts = (headers: Record<string, string>, body?: any): RequestInit => ({
  method: body ? "POST" : "GET",
  headers: body ? { ...headers, "Content-Type": "application/json" } : headers,
  body: body && JSON.stringify(body),
  signal: AbortSignal.timeout(20000),
  redirect: "error",
});
const bearer = (k: string) => ({ Authorization: "Bearer " + env[k] });
type Reader = { name: string; key: string; cap: number; read: (url: string) => Promise<string | undefined> };
export const readers: Reader[] = [
  {
    // Free and local: fetch through the public-address guard, extract with trafilatura in the scrapers container.
    name: "trafilatura",
    key: "SCRAPERS_URL",
    cap: 100000,
    read: async (url) => {
      const html = await safeGet(new URL(url), { "User-Agent": "Mozilla/5.0 (ETC-intelligence)" }, 15000);
      return (await json(await fetch(env.SCRAPERS_URL + "/extract", opts({}, { html, url })))).text;
    },
  },
  {
    name: "jina",
    key: "JINA_API_KEY",
    cap: 1500,
    read: async (url) =>
      (await json(await fetch("https://r.jina.ai/" + url, opts({ ...bearer("JINA_API_KEY"), Accept: "application/json", "X-Retain-Images": "none" }))))
        .data?.content,
  },
  {
    // browser=false costs 1 of the 10,000 monthly credits.
    name: "scrapingant",
    key: "SCRAPINGANT_API_KEY",
    cap: 2000,
    read: async (url) =>
      (await json(await fetch("https://api.scrapingant.com/v2/markdown?" + new URLSearchParams({ url, browser: "false" }), opts({ "x-api-key": env.SCRAPINGANT_API_KEY! }))))
        .markdown,
  },
  {
    // Plain request (no JS, no anti-bot) costs 1 of the 1,000 monthly credits.
    name: "scrapfly",
    key: "SCRAPFLY_API_KEY",
    cap: 600,
    read: async (url) =>
      (await json(await fetch("https://api.scrapfly.io/scrape?" + new URLSearchParams({ key: env.SCRAPFLY_API_KEY!, url, format: "text" }), opts({}))))
        .result?.content,
  },
  {
    name: "crawl4ai",
    key: "CRAWL4AI_API_KEY",
    cap: 200,
    read: async (url) =>
      (await json(await fetch("https://api.crawl4ai.com/tools/scrape", opts(bearer("CRAWL4AI_API_KEY"), { url, format: "md", max_chars: 6000 }))))
        .data?.markdown,
  },
  {
    name: "contextdev",
    key: "CONTEXT_DEV_API_KEY",
    cap: 200,
    read: async (url) =>
      (await json(await fetch("https://api.context.dev/v1/web/scrape", opts(bearer("CONTEXT_DEV_API_KEY"), { url, formats: { markdown: true } }))))
        .markdown?.data,
  },
  {
    name: "firecrawl",
    key: "FIRECRAWL_API_KEY",
    cap: 150,
    read: async (url) =>
      (await json(await fetch("https://api.firecrawl.dev/v2/scrape", opts(bearer("FIRECRAWL_API_KEY"), { url, formats: ["markdown"], onlyMainContent: true }))))
        .data?.markdown,
  },
];
async function take(d: DB, r: Reader) {
  if (r.name === "jina" && !(await reserveJina(d))) return false;
  const { rows } = await d.query(
    "insert into api_usage(provider,month,calls) values($1,date_trunc('month',now()),1) on conflict(provider,month) do update set calls=api_usage.calls+1 returning calls",
    [r.name],
  );
  return rows[0].calls <= r.cap;
}
// One-time allowance shared by the reader and search, never reset by month.
// This call ceiling is deliberately conservative. It cannot track vendor tokens.
export async function reserveJina(d: DB) {
  const result = await d.query(`insert into api_usage(provider,month,calls)
    values('lifetime:jina',date '2000-01-01',1)
    on conflict(provider,month) do update set calls=api_usage.calls+1
    where api_usage.calls<280 returning calls`);
  return !!result.rowCount;
}
export async function readPage(d: DB, url: string, list = readers) {
  const deadline = Date.now() + 50000;
  try {
    const target = new URL(canonical(url)!);
    if (target.protocol !== "https:") return;
    // Never disclose a query string, fragment or credentials to a reader.
    target.search = "";
    target.hash = "";
    if (list.some((r) => readers.includes(r))) await publicEndpoint(target);
    url = target.href;
  } catch { return; }
  for (const r of list) {
    if (Date.now() > deadline) break;
    if (readers.includes(r) && r.name !== "trafilatura" && !confirmedFree(r.name)) continue;
    if (!env[r.key] || !(await take(d, r))) continue;
    try {
      const text = (await r.read(url))?.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
      if (text && text.length > 80) return text;
    } catch {}
  }
}
// Search engines return ~160-character snippets: read the page for the few that look relevant but are cut short.
export const engines = ["google", "search", "duckduckgo", "serpapi", "searchapi", "you", "jina", "firecrawl", "crawl4ai", "contextdev", "tavily", "exa"];
export async function enrich(d: DB, source: string, items: Item[], read = readPage) {
  if (!engines.includes(source)) return items;
  const short = items
    .filter((x) => (!x.synthetic || read !== readPage) && x.url?.startsWith("https://") && x.text.length < 400 && /english|ielts|toefl|toeic|\besl\b|pronunciation|accent/i.test(x.text))
    .slice(0, 3);
  await Promise.all(
    short.map(async (x) => {
      const page = await read(d, x.url!);
      // Supplemental page text is untrusted context. Never extract contacts from it.
      if (page) x.text = (x.text + " " + page.slice(0, 1500)).slice(0, 6000);
    }),
  );
  return items;
}
