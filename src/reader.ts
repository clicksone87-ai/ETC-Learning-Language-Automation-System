// Web extraction: reads the main text of a page when a search result's snippet is too short to judge.
// Readers are tried in order; each has a monthly call cap below its free allowance (api_usage table).
import { confirmedFree, publicEndpoint, safeGet, webEngines } from "./adapters.ts";
import { ProviderHttpError } from "./http.ts";
import { reserveReader } from "./usage.ts";
export { reserveJina } from "./usage.ts";
import type { DB } from "./db.ts";
import { mentionsEnglishExam } from "./exams.ts";
import { canonical, library, sha, type Item } from "./intent.ts";

const env = process.env;
// Short-lived worker state only. No response, URL, or raw header is cached.
const pauses = new Map<string, number>();
const paused = (key: string) => (pauses.get(key) ?? 0) > Date.now();
function pause(key: string, error: ProviderHttpError) {
  const floor = error.status === 503 ? 30 : 1440;
  const until = Math.max(pauses.get(key) ?? 0, Date.now() + floor * 60_000, error.retryAt?.getTime() ?? 0);
  if (pauses.size >= 2048 && !pauses.has(key)) pauses.delete(pauses.keys().next().value!);
  pauses.set(key, until);
  return new Date(until);
}
class ReaderServiceError extends ProviderHttpError {}
const json = async (r: Response) => {
  if (!r.ok) {
    void r.body?.cancel().catch(() => {});
    throw new ReaderServiceError(r.status, r.headers.get("retry-after"));
  }
  return (await r.json()) as any;
};
const opts = (signal: AbortSignal, headers: Record<string, string>, body?: any): RequestInit => ({
  method: body ? "POST" : "GET",
  headers: body ? { ...headers, "Content-Type": "application/json" } : headers,
  body: body && JSON.stringify(body),
  signal,
  redirect: "error",
});
const bearer = (k: string) => ({ Authorization: "Bearer " + env[k] });
type Reader = { name: string; key: string; cap: number; read: (url: string, signal: AbortSignal) => Promise<string | undefined> };
export const readers: Reader[] = [
  {
    // Free and local: fetch through the public-address guard, extract with trafilatura in the scrapers container.
    name: "trafilatura",
    key: "SCRAPERS_URL",
    cap: 100000,
    read: async (url, signal) => {
      const html = await safeGet(new URL(url), { "User-Agent": "Mozilla/5.0 (ETC-intelligence)" }, 15000, signal);
      return (await json(await fetch(env.SCRAPERS_URL + "/extract", opts(signal, {}, { html, url })))).text;
    },
  },
  {
    name: "jina",
    key: "JINA_API_KEY",
    cap: 1500,
    read: async (url, signal) =>
      (await json(await fetch("https://r.jina.ai/" + url, opts(signal, { ...bearer("JINA_API_KEY"), Accept: "application/json", "X-Retain-Images": "none" }))))
        .data?.content,
  },
  {
    // browser=false costs 1 of the 10,000 monthly credits.
    name: "scrapingant",
    key: "SCRAPINGANT_API_KEY",
    cap: 2000,
    read: async (url, signal) =>
      (await json(await fetch("https://api.scrapingant.com/v2/markdown?" + new URLSearchParams({ url, browser: "false" }), opts(signal, { "x-api-key": env.SCRAPINGANT_API_KEY! }))))
        .markdown,
  },
  {
    // Plain request (no JS, no anti-bot) costs 1 of the 1,000 monthly credits.
    name: "scrapfly",
    key: "SCRAPFLY_API_KEY",
    cap: 600,
    read: async (url, signal) =>
      (await json(await fetch("https://api.scrapfly.io/scrape?" + new URLSearchParams({ key: env.SCRAPFLY_API_KEY!, url, format: "text" }), opts(signal, {}))))
        .result?.content,
  },
  {
    name: "crawl4ai",
    key: "CRAWL4AI_API_KEY",
    cap: 200,
    read: async (url, signal) =>
      (await json(await fetch("https://api.crawl4ai.com/tools/scrape", opts(signal, bearer("CRAWL4AI_API_KEY"), { url, format: "md", max_chars: 6000 }))))
        .data?.markdown,
  },
  {
    name: "contextdev",
    key: "CONTEXT_DEV_API_KEY",
    cap: 200,
    read: async (url, signal) =>
      (await json(await fetch("https://api.context.dev/v1/web/scrape", opts(signal, bearer("CONTEXT_DEV_API_KEY"), { url, formats: { markdown: true } }))))
        .markdown?.data,
  },
  {
    name: "firecrawl",
    key: "FIRECRAWL_API_KEY",
    cap: 150,
    read: async (url, signal) =>
      (await json(await fetch("https://api.firecrawl.dev/v2/scrape", opts(signal, bearer("FIRECRAWL_API_KEY"), { url, formats: ["markdown"], onlyMainContent: true }))))
        .data?.markdown,
  },
];
export async function readPage(d: DB, url: string, list = readers) {
  const signal = AbortSignal.timeout(20_000);
  let hostKey: string, pageKey: string;
  try {
    const target = new URL(canonical(url)!);
    if (target.protocol !== "https:") return;
    // Never disclose a query string, fragment or credentials to a reader.
    target.search = "";
    target.hash = "";
    url = target.href;
    hostKey = sha("host:" + target.origin);
    pageKey = sha(url);
    if (paused(hostKey) || paused(pageKey)) return;
    if (list.some((r) => readers.includes(r))) await publicEndpoint(target, signal);
  } catch { return; }
  const stopped = () => signal.aborted || paused(hostKey) || paused(pageKey);
  for (const r of list) {
    if (stopped()) break;
    if (readers.includes(r) && r.name !== "trafilatura" && !confirmedFree(r.name)) continue;
    if (paused(r.name)) continue;
    if (!env[r.key] || !(await reserveReader(d, r.name, r.cap))) continue;
    // A concurrent item can receive a refusal during DNS or quota reservation.
    if (stopped()) break;
    if (paused(r.name)) continue;
    try {
      const text = (await r.read(url, signal))?.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\s+/g, " ").trim();
      if (!signal.aborted && text && text.length > 80) return text;
    } catch (error) {
      // Only the guarded origin GET throws ProviderHttpError here. A refusal from the
      // destination must not cause a second fetch through an external reader.
      if (error instanceof ProviderHttpError && [401, 402, 403, 407, 429, 451, 503].includes(error.status)) {
        const throttled = error.status === 429 || error.status === 503;
        if (!(error instanceof ReaderServiceError)) {
          pause(throttled ? hostKey : pageKey, error);
          return;
        }
        // A reader's own API can be unavailable independently of the target.
        // Shared search accounts also consult this deadline after a restart.
        const until = pause(r.name, error);
        if ((throttled || error.status === 402) && r.name !== "trafilatura")
          await d.query("update source_configs set retry_after=greatest(retry_after,$2::timestamptz) where source=$1", [r.name, until]);
      }
      if (error instanceof Error && ["Invalid endpoint", "Private endpoint blocked"].includes(error.message)) return;
    }
  }
}
// Search engines return ~160-character snippets: read the page for the few that look relevant but are cut short.
export const engines = webEngines;
const subjects = library.map(row => row[3].toLowerCase());
export function learningTopic(text: string) {
  return mentionsEnglishExam(text) || /english|ielts|toefl|toeic|\besl\b|pronunciation|accent|ingles|انگلش|英会話|英文/i.test(text)
    || subjects.some(word => text.toLowerCase().includes(word));
}
export async function enrich(d: DB, source: string, items: Item[], read = readPage) {
  if (!engines.includes(source)) return items;
  const short = items
    .filter((x) => (!x.synthetic || read !== readPage) && x.url?.startsWith("https://") && x.text.length < 400 && learningTopic(x.text))
    .slice(0, 3);
  // Coalesce only identical links within this batch. Distinct query IDs can identify different posts.
  const pages = new Map<string, ReturnType<typeof readPage>>();
  await Promise.all(
    short.map(async (x) => {
      const url = x.url!;
      const pending = pages.get(url) ?? read(d, url);
      pages.set(url, pending);
      const page = await pending;
      // Supplemental page text is untrusted context. Never extract contacts from it.
      if (page) x.text = (x.text + " " + page.slice(0, 1500)).slice(0, 6000);
    }),
  );
  return items;
}
