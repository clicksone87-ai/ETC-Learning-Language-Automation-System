import https from "node:https";
import { setTimeout as delay } from "node:timers/promises";
import { checkResponse, ProviderHttpError } from "./http.ts";
import { DAY_MS, SOCIAL_DAYS, WEB_DAYS, webEngines } from "./freshness.ts";
export { fresh, social, webEngines } from "./freshness.ts";
import { lookup } from "node:dns/promises";
import { gunzipSync } from "node:zlib";
import ipaddr from "ipaddr.js";
import { XMLParser } from "fast-xml-parser";
import { parse } from "csv-parse/sync";
import { canonical, sha, itemSchema, type Item } from "./intent.ts";
import { actorBudget, reserveActor, reserveSearch, trialCalls } from "./usage.ts";
import { check, pool, rows } from "./db.ts";

const env = process.env;
const feeds = ["rss", "forum", "tutor", "community"];
const required: Record<string, string[]> = {
  facebook: ["FACEBOOK_PAGE_TOKEN", "FACEBOOK_PAGE_ID", "META_GRAPH_VERSION"],
  instagram: ["INSTAGRAM_TOKEN", "INSTAGRAM_MEDIA_ID", "META_GRAPH_VERSION"],
  search: ["SEARX_URL"],
  // Served by the scrapers container (the owner's GitHub repositories plus ddgs).
  duckduckgo: ["SCRAPERS_URL"],
  fbsearch: ["SCRAPERS_URL", "FACEBOOK_COOKIES"],
  fbgroups: ["SCRAPERS_URL", "FACEBOOK_GROUPS", "FACEBOOK_COOKIES"],
  x: ["SCRAPERS_URL", "X_USERNAME", "X_EMAIL", "X_PASSWORD"],
  xcommunity: ["SCRAPERS_URL", "X_COMMUNITIES"],
  ighashtags: ["SCRAPERS_URL"],
  tavily: ["TAVILY_API_KEY"],
  // Search APIs on free allowances; source_configs.monthly_cap keeps each under its quota.
  exa: ["EXA_API_KEY"],
  serpapi: ["SERPAPI_API_KEY"],
  searchapi: ["SEARCHAPI_API_KEY"],
  you: ["YOU_API_KEY"],
  jina: ["JINA_API_KEY"],
  firecrawl: ["FIRECRAWL_API_KEY"],
  crawl4ai: ["CRAWL4AI_API_KEY"],
  contextdev: ["CONTEXT_DEV_API_KEY"],
  // Apify Store actors, paid from the $5 monthly free credit (see apifyBudget).
  apifyfb: ["APIFY_TOKEN"],
  apifyli: ["APIFY_TOKEN"],
  apifyx: ["APIFY_TOKEN"],
  apifyxs: ["APIFY_TOKEN"],
  apifyig: ["APIFY_TOKEN"],
  threads: ["THREADS_TOKEN"],
  telegram: ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"],
  inbound: ["INBOUND_TOKEN"],
};
// Sources with more than one way in: ready when any one set of keys is present.
const anyOf: Record<string, string[][]> = {
  google: [["SERPER_API_KEY"], ["SCRAPINGBEE_API_KEY"], ["SEARX_URL"]],
  reddit: [["SCRAPERS_URL", "REDDIT_SESSION"], ["REDDIT_CLIENT_ID", "REDDIT_CLIENT_SECRET"]],
};
const scraped = ["duckduckgo", "fbsearch", "fbgroups", "x", "xcommunity", "ighashtags"];
const metered = new Set(["tavily", "exa", "serpapi", "searchapi", "you", "jina", "firecrawl", "crawl4ai", "contextdev", "apifyfb", "apifyli", "apifyx", "apifyxs", "apifyig"]);
export function confirmedFree(service: string) {
  return !!env.CONFIRMED_FREE_SOURCES?.split(",").map((name) => name.trim()).includes(service);
}
export function meter(id: string) {
  if (id === "google") {
    if (env.SERPER_API_KEY && confirmedFree("serper")) return "serper";
    if (env.SCRAPINGBEE_API_KEY && confirmedFree("scrapingbee") && trialCalls() > 0) return "scrapingbee";
  }
  return metered.has(id) ? id : undefined;
}
export function missing(id: string): string[] {
  // The publisher retired this Store actor. Keep parsed history and other
  // Apify connectors, but never schedule it or reserve requests for it.
  if (id === "apifyx") return ["DISCONTINUED_ACTOR"];
  if (id === "google" && !meter(id)) return env.SEARX_URL ? [] : ["SEARX_URL"];
  if (metered.has(id) && !confirmedFree(id)) return ["CONFIRMED_FREE_SOURCES"];
  if (anyOf[id])
    return anyOf[id].some((g) => g.every((k) => env[k]))
      ? []
      : anyOf[id][0].filter((k) => !env[k]);
  const keys = feeds.includes(id)
    ? [id.toUpperCase() + "_URL"]
    : (required[id] ?? []);
  return keys.filter((k) => !env[k]);
}
export function health(s: any) {
  if (s.id === "apifyx") return "Discontinued";
  if (!s.authorized) return "Permission missing";
  if (missing(s.id).includes("CONFIRMED_FREE_SOURCES")) return "Free access unconfirmed";
  if (missing(s.id).length) return "Credentials missing";
  if (!s.enabled) return "Disabled";
  if (s.kind !== "import" && env.DISCOVERY_ENABLED !== "true") return "Blocked";
  if (s.failed && (!s.success || s.failed > s.success)) return "Degraded";
  return s.success ? "Healthy" : "Ready";
}
export function parseCSV(raw: string) {
  const values = parse(raw, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
    max_record_size: 9000,
  }) as any[];
  check(
    values.length > 0 && values.length <= 200,
    "Import between 1 and 200 rows",
  );
  return values.map((v) =>
    itemSchema.parse({
      ...v,
      synthetic: ["true", "1", "yes"].includes(v.synthetic?.toLowerCase()),
    }),
  );
}
export function publicAddress(address: string) {
  return ipaddr.process(address).range() === "unicast";
}
export async function safeGet(
  u: URL,
  headers: Record<string, string> = {},
  timeout = 30000, // search APIs often take 10-20 s
  budget?: AbortSignal,
) {
  const address = await publicEndpoint(u, budget);
  const timer = AbortSignal.timeout(timeout);
  return readAt(u, headers, budget ? AbortSignal.any([timer, budget]) : timer, address);
}
export async function publicEndpoint(u: URL, signal?: AbortSignal) {
  signal?.throwIfAborted();
  check(
    u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      u.hostname.includes("."),
    "Invalid endpoint",
  );
  const all = await Promise.race([
    lookup(u.hostname, { all: true, family: 4 }),
    delay(8000, undefined, { ref: false, signal }).then(() => { throw Error("DNS timeout"); }),
  ]);
  check(
    all.length && all.every((x) => publicAddress(x.address)),
    "Private endpoint blocked",
  );
  return all[0].address;
}
function readAt(u: URL, headers: Record<string, string>, signal: AbortSignal, address: string) {
  return new Promise<string>((resolve, reject) => {
    const req = https.get(
      u,
      {
        headers,
        agent: false,
        family: 4,
        lookup: (_h, _o, cb) => cb(null, address, 4),
        signal,
      },
      (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new ProviderHttpError(res.statusCode ?? 502, res.headers["retry-after"]));
        }
        let size = 0;
        const data: Buffer[] = [];
        res.on("data", (c) => {
          size += c.length;
          if (size > 1500000) req.destroy(Error("Size limit"));
          else data.push(c);
        });
        res.on("error", reject);
        res.on("end", () => {
          // Stack Exchange always gzips, whatever the request asks for.
          const body = Buffer.concat(data);
          try {
            resolve(
              (res.headers["content-encoding"] === "gzip" ? gunzipSync(body, { maxOutputLength: 6000000 }) : body).toString("utf8"),
            );
          } catch (error) {
            reject(error);
          }
        });
      },
    );
    req.on("error", reject);
  });
}
// Login/token calls go only to fixed platform hosts, never to user-supplied URLs.
async function post(url: string, init: { headers: Record<string, string>; body: string }, timeout = 10000) {
  const r = await fetch(url, {
    method: "POST",
    redirect: "error",
    ...init,
    signal: AbortSignal.timeout(timeout),
  });
  checkResponse(r);
  return (await r.json()) as any;
}
// Verify the shared account before accelerating basic searches. Local
// reservations alone cannot see credits used by other applications.
export async function tavilyAllowance(get = fetch) {
  const response = await get("https://api.tavily.com/usage", {
    headers: {Authorization:"Bearer " + env.TAVILY_API_KEY},
    redirect:"error", signal:AbortSignal.timeout(8000),
  });
  checkResponse(response);
  const {account,key} = await response.json();
  check(account?.current_plan === "Researcher" && account.plan_limit === 1000 &&
    account.paygo_usage === 0 && (account.paygo_limit == null || account.paygo_limit === 0) &&
    Number.isSafeInteger(account.plan_usage) && account.plan_usage >= 0 &&
    Number.isSafeInteger(key?.usage) && key.usage >= 0 &&
    (key.limit == null || Number.isSafeInteger(key.limit)), "Free plan not verified");
  check(account.plan_usage < 950 && key.usage < Math.min(950,key.limit ?? 950), "Source quota exhausted");
}

const actors: Record<string, string> = {
  apifyfb: "scraper_one~facebook-posts-search",
  apifyli: "harvestapi~linkedin-post-search",
  apifyx: "kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest",
  // Keyword search on X's Latest tab, $0.28/1k results + $0.0002 start on FREE.
  // Free plans get 1,000 results a month from it (source_configs caps 48 runs of 20).
  apifyxs: "getanyapi~twitter-search-scraper",
  // Top public reels for a hashtag or keyword, $0.38/1k; reels older than the
  // date filter are skipped server-side and never charged.
  apifyig: "socialscrapers~instagram-hashtag-scraper",
};
export const actorSources = Object.keys(actors);
// FREE-tier list prices for 20 items, from each actor's Store pricing (19 Dec 2026).
// `cost` is the expected charge used to rank yield; `limit` is passed to Apify
// as maxTotalChargeUsd and is the most a run can spend.
const actorCost: Record<string, { cost: number; limit: number }> = {
  apifyfb: { cost: 0.095, limit: 0.10 },
  apifyli: { cost: 0.04, limit: 0.05 },
  apifyx: { cost: 0.003, limit: 0.10 },
  apifyxs: { cost: 0.006, limit: 0.01 },
  apifyig: { cost: 0.01, limit: 0.02 },
};
// Spend the cap evenly over Apify's usage cycle. With f the elapsed fraction
// (plus one day of lead so a run can start on day one), a run may start only if
// reported usage, its own maximum charge and the headroom kept for better-yielding
// actors fit inside cap × f. By the cycle's last day the whole cap is available.
export function apifyPace(used: number, charge: number, cap: number, start: number, end: number,
  now = Date.now(), headroom = 0) {
  const f = Math.min(1, Math.max(0, (now - start + DAY_MS) / (end - start)));
  return used + charge + headroom <= cap * f + 1e-9;
}
// Apify reports its own cycle. Fall back to the UTC calendar month if absent or implausible.
export function usageCycle(cycle: any, now = Date.now()) {
  const start = Date.parse(cycle?.startAt), end = Date.parse(cycle?.endAt);
  if (start <= now && now < end && end - start >= 27 * DAY_MS && end - start <= 32 * DAY_MS) return { start, end };
  const d = new Date(now);
  return { start: Date.UTC(d.getUTCFullYear(), d.getUTCMonth()), end: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1) };
}
// A run leaves room for one run of every configured actor that produced more
// qualified results per dollar over 30 days. Unmeasured actors rank first.
export function actorHeadroom(id: string, measured: { source: string; qualified: number; runs: number }[]) {
  const value = (s: string) => {
    const m = measured.find(r => r.source === s);
    return m?.runs ? m.qualified / (m.runs * actorCost[s].cost) : Infinity;
  };
  const own = value(id);
  return Math.max(0, ...actorSources.filter(s => s !== id && !missing(s).length && value(s) > own)
    .map(s => actorCost[s].limit));
}
async function pacedActor(id: string) {
  const { used, cap, cycle } = await apifyBudget();
  const measured = await rows(pool, `select source, coalesce(sum(qualified),0)::int qualified, count(*)::int runs
    from discovery_runs where source=any($1) and not synthetic and failure is null
      and created>now()-interval '30 days' group by source`, [actorSources]);
  const { start, end } = usageCycle(cycle);
  check(apifyPace(used, actorCost[id].limit, cap, start, end, Date.now(), actorHeadroom(id, measured)),
    "Source paced");
  return { used, cap };
}
export function actorInput(id: string, q: Query, now = Date.now()) {
  const since = new Date(now - SOCIAL_DAYS * DAY_MS);
  switch (id) {
    case "apifyfb": return { query: q.phrase, resultsCount: 20, searchType: "latest" };
    case "apifyli": return { searchQueries: [q.phrase], maxPosts: 20, postedLimit: "week", sortBy: "date" };
    // Bare words are ANDed; the phrase stays in its own language, so no lang: filter.
    case "apifyxs": return { query: q.phrase + " -filter:retweets since:" + since.toISOString().slice(0, 10),
      queryType: "Latest", maxItems: 20 };
    // Details give the post's exact time; without them the row stays undated.
    case "apifyig": return { hashtags: [q.phrase], resultsLimit: 20, maxItems: 20, includeDetails: true,
      onlyPostsNewerThan: since.toISOString() };
    default: return xActorInput(q);
  }
}
// X IDs are snowflakes: the creation time in ms is (id >> 22) + 1288834974657.
// A supplied time that disagrees by more than ten minutes is not verifiable.
function tweetTime(id: string, value: unknown) {
  const stated = publication(value);
  if (!stated || stated === "invalid") return stated;
  const minted = Number((BigInt(id) >> 22n) + 1288834974657n);
  return Math.abs(Date.parse(stated) - minted) <= 600_000 ? stated : undefined;
}
// Check the account again on every attempt. A plan change or a missing
// field closes the route even when an old local opt-in is still present.
export async function apifyBudget(get = fetch) {
  const read = async (path: string) => {
    const r = await get("https://api.apify.com/v2/users/me" + path, {
      headers: { Authorization: "Bearer " + env.APIFY_TOKEN },
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
    checkResponse(r);
    return (await r.json()).data;
  };
  const plan = (await read(""))?.plan;
  check(plan?.id === "FREE" && plan.tier === "FREE" && plan.monthlyBasePriceUsd === 0 &&
    Number.isFinite(plan.monthlyUsageCreditsUsd) && plan.monthlyUsageCreditsUsd > 0,
    "Free plan not verified");
  const usage = await read("/limits");
  const limit = usage?.limits?.maxMonthlyUsageUsd;
  check(Number.isFinite(limit) && limit > 0 && limit <= plan.monthlyUsageCreditsUsd,
    "Free plan not verified");
  const used = usage?.current?.monthlyUsageUsd;
  const cap = Math.min(4.5, limit, Number(env.APIFY_BUDGET_USD || 4.5));
  actorBudget(used, cap);
  return { used, cap, cycle: usage?.monthlyUsageCycle };
}
// One search engine per hour in turn, all sharing SerpApi's 250 free searches a month.
// Only engines that filter to the past week server-side (Bing and Yahoo results carry no date).
const serpEngines = ["google", "duckduckgo"];
const socialSince = () => new Date(Date.now() - SOCIAL_DAYS * DAY_MS);
const webSince = () => new Date(Date.now() - WEB_DAYS * DAY_MS);
// Drop malformed dates. An invalid supplied date must never become a
// missing one eligible for a search engine's week-filter exception.
function publication(value: unknown) {
  if (value == null || value === "") return;
  const s = String(value);
  const day = s.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (day && (!Number.isFinite(Date.parse(day)) || !new Date(day).toISOString().startsWith(day))) return "invalid";
  const t = /^\d{10,13}$/.test(s)
    ? Number(s) * (s.length === 10 ? 1000 : 1)
    : Date.parse(s);
  return Number.isFinite(t) && t > 0 && t <= Date.now() ? new Date(t).toISOString() : "invalid";
}

// Only explicit publication times can broaden the window. A search
// snippet, a crawl time or a last-modified date is not publication evidence.
function webPublication(r: any) {
  return publication(r.published_at ?? r.publishedDate ?? r.published_date ?? r.datePublished ??
    r.metadata?.published_at ?? r.metadata?.publishedDate ?? r.metadata?.datePublished ??
    r.metadata?.["article:published_time"]) ?? googleDate(r.date);
}
// Google shows the post date on results as "3 days ago" or "Dec 15, 2026".
const unitMs: Record<string, number> = { minute: 60_000, hour: 3_600_000, day: 86_400_000, week: 604_800_000 };
export function googleDate(s: unknown, now = Date.now()) {
  if (typeof s !== "string") return;
  const m = s.trim().match(/^(\d{1,3}|an?) (minute|hour|day|week)s? ago$/i);
  if (m) return new Date(now - (/^\d/.test(m[1]) ? Number(m[1]) : 1) * unitMs[m[2].toLowerCase()]).toISOString();
  const t = /^[A-Z][a-z]{2} \d{1,2}, \d{4}$/.test(s.trim()) ? Date.parse(s) : NaN;
  return Number.isFinite(t) && t <= now ? new Date(t).toISOString() : undefined;
}
// Like the owner's event-leads system: search the platforms where people post their requests,
// and leave out pages selling lessons. The classifier still rejects tutors and academies.
// Live 19 Dec: learners' own requests came from Facebook groups, Reddit and X; Instagram and
// LinkedIn results were academies and tutors. Tavily and Exa limited to social sites were the same.
export const socialSites = "(site:facebook.com OR site:reddit.com OR site:x.com)";
const notSellers = '-"we offer" -"enroll now" -"join our" -"our courses" -"admissions open"';
export const socialQuery = (phrase: string) => phrase + " " + socialSites + " " + notSellers;

// Google results can also arrive via aggregators without an engine label.
// Some SearXNG versions return relative links or the malformed http:///url.
function googleWrapper(link: string) {
  const url = URL.parse(link.trim().replace(/^(?:https?:\/\/)?\/(?=(?:url|goto)\/?(?:[?#]|$))/i,
    "https://google.com/"));
  if (url && /(^|\.)google\.[a-z.]+\.?$/i.test(url.hostname) && /^\/(?:url|goto)\/?$/i.test(url.pathname))
    return url;
}

// Only the adapter can supply an alternate link. The symbol cannot come from
// provider JSON and is discarded by Object.entries before schema validation.
const alternateLink = Symbol("alternateLink");

// Never visit a wrapper, decode an opaque token or use display text as a URL.
function searchLink(link: unknown, alternate?: unknown) {
  const wrapper = typeof link === "string" && googleWrapper(link);
  if (!wrapper) return link;
  const direct = (value: unknown) => {
    if (typeof value !== "string" || !/^https?:\/\/[^/]/i.test(value) || googleWrapper(value)) return null;
    try { return canonical(value); } catch { return null; }
  };
  const targets = [...wrapper.searchParams.getAll("q"), ...wrapper.searchParams.getAll("url")];
  return (targets.length === 1 && direct(targets[0])) || direct(alternate);
}

// SearXNG's Google results carry opaque redirect tokens. Google answers its own /url
// endpoint with a plain 302 to the post: read only that Location header, never follow it.
export async function resolveGoogleLinks(data: any, get: typeof fetch = fetch) {
  if (!Array.isArray(data?.results)) return;
  const opaque = data.results.filter((r: any) => typeof r?.url === "string" && googleWrapper(r.url) && !searchLink(r.url, r.link));
  await Promise.all(opaque.slice(0, 20).map(async (r: any) => {
    try {
      const res = await get("https://www.google.com/url?" + googleWrapper(r.url)!.searchParams,
        { redirect: "manual", signal: AbortSignal.timeout(8000) });
      await res.body?.cancel();
      const to = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (to && /^https:\/\/[^/]/i.test(to) && !googleWrapper(to) && canonical(to)) r.url = to;
    } catch {}
  }));
}

// A pinned or reordered hit is not a cursor. Keep only bounded hashes
// of previously observed identifiers, including an old single-ID checkpoint.
function ranked(items: Item[], previous?: string) {
  const key = (value: string) => sha(value).slice(0, 32);
  const seen = new Set(!previous ? [] : previous.startsWith("v2:")
    ? previous.slice(3).split(",").filter(h => /^[a-f0-9]{32}$/.test(h)).slice(0, 150)
    : [key(previous)]);
  const page = new Set<string>();
  const unseen = items.filter(item => {
    const id = item.externalId || canonical(item.url);
    if (!id) return true;
    const hash = key(id);
    if (page.has(hash)) return false;
    page.add(hash);
    return !seen.has(hash);
  });
  const history = [...new Set([...page, ...seen])].slice(0, 150);
  return { unseen, checkpoint: history.length ? "v2:" + history.join(",") : previous };
}
const list = (v: any): any[] => (Array.isArray(v) ? v : v ? [v] : []);
function clean(v: any) {
  return String(v?.["#text"] ?? v ?? "")
    .replace(/<[^>]{1,500}>/g, " ")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(x[0-9a-f]{1,6}|[0-9]{1,7});/gi, (_, code: string) => {
      const n = code.toLowerCase().startsWith("x") ? parseInt(code.slice(1), 16) : Number(code);
      return n >= 32 && n <= 0x10ffff && !(n >= 0xd800 && n <= 0xdfff) ? String.fromCodePoint(n) : " ";
    })
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}
export function feedItems(xml: string, options: { originalDatesOnly?: boolean; titleOnly?: boolean } = {}) {
  check(!/<!DOCTYPE|<!ENTITY/i.test(xml), "Unsafe XML");
  const root = new XMLParser({
    ignoreAttributes: false,
    processEntities: false,
    parseTagValue: false,
    maxNestedTags: 40,
  }).parse(xml);
  check(root.feed || root.rss?.channel, "Unrecognized feed");
  return list(root.feed?.entry ?? root.rss?.channel?.item)
    .slice(0, 50)
    .map((v) => ({
      text:
        options.titleOnly ? clean(v.title) :
          clean(v.title) + " " + clean(v.description ?? v.content ?? v.summary),
      url: clean(list(v.link)[0]?.["@_href"] ?? list(v.link)[0]),
      externalId: clean(v.id ?? v.guid),
      published: v.published ?? v.pubDate ?? (options.originalDatesOnly ? undefined : v.updated),
    }));
}
export type Query = {
  phrase: string;
  lang: string;
  market?: string;
  checkpoint?: string;
};
type Result = { items: Item[]; checkpoint?: string };
export interface SourceAdapter {
  initialize(): void;
  validateConfiguration(): boolean;
  healthCheck(): string;
  discover(q: Query): Promise<Result>;
  fetch(url: URL, h: Record<string, string>): Promise<string>;
  normalize(data: any): Item[];
  checkpoint(): string | undefined;
  getMetrics(): { items: number; ms: number };
  shutdown(): void;
}
// Apify's X actor expects Unix seconds as text and uses the legacy ISO
// code for Indonesian. Keep the query and evidence language unchanged.
export function xActorInput(q: Query) {
  return {
    searchTerms: [q.phrase + " -filter:retweets"],
    maxItems: 20,
    queryType: "Latest",
    // The actor does not accept Croatian or Serbian as filters. Keep
    // the native query and omit its optional language field in that case.
    ...(["hr", "sr"].includes(q.lang) ? {} : { lang: q.lang === "id" ? "in" : q.lang }),
    since_time: String(Math.floor(+socialSince() / 1000)),
  };
}
export function adapter(id: string, get = safeGet): SourceAdapter {
  let next: string | undefined,
    stats = { items: 0, ms: 0 };
  function normalize(data: any): Item[] {
    let events: any[];
    if (feeds.includes(id)) {
      const socialFeed = /^https:\/\/mastodon\.social\/tags\//i.test(env[id.toUpperCase() + "_URL"] ?? "");
      events = feedItems(data, { originalDatesOnly: socialFeed });
      if (socialFeed) {
        // Keep only verifiable status permalinks. A federated server can use a
        // completely different host from the feed, but its seven-day expiry must follow it.
        events = events.filter(row => /^https:\/\/[^/]+\/(?:@[^/]+|users\/[^/]+\/statuses)\/[0-9]+\/?(?:[?#]|$)/i.test(row.url))
          .map(row => ({...row, published:publication(row.published)}));
      }
    }
    // The scrapers container already returns items in this system's shape.
    else if ((scraped.includes(id) || id === "reddit") && Array.isArray(data?.items)) events = data.items;
    else
      switch (id) {
        case "facebook":
          events = data.data.flatMap((post: any) =>
            list(post.comments?.data).map((c) => ({
              text: c.message,
              externalId: c.id,
              url: c.permalink_url || post.permalink_url,
              published: c.created_time,
            })),
          );
          break;
        case "instagram":
          events = data.data.map((c: any) => ({
            text: c.text,
            externalId: c.id,
            published: c.timestamp,
          }));
          break;
        case "google":
          if (data.organic || data.organic_results) {
            // Serper (organic) or ScrapingBee (organic_results).
            events = (data.organic ?? data.organic_results).map((r: any) => ({
              text: r.title + " " + (r.snippet ?? r.description ?? ""),
              url: r.link || r.url, [alternateLink]: r.url,
              published: webPublication(r),
            }));
            break;
          }
        // falls through to the SearXNG shape
        case "search":
          if (!Array.isArray(data?.results)) throw Error("Invalid search response");
          if (!data.results.length && data.unresponsive_engines?.length) {
            const errors = data.unresponsive_engines;
            // Only known transient timeouts get local retry treatment. Preserve
            // denials even if another engine timed out in the same request.
            if (Array.isArray(errors) && errors.every(e => Array.isArray(e) && e.length === 2 &&
                typeof e[0] === "string" && !!e[0] && e[1] === "timeout"))
              throw Error("Search engines timed out");
            if (Array.isArray(errors) && errors.some(e => Array.isArray(e) &&
                typeof e[1] === "string" && /captcha|access denied|too many requests|forbidden/i.test(e[1])))
              throw Error("Search engine access restricted");
            throw Error("Search engines unavailable");
          }
          // A single missing, invalid or future-dated hit must not discard usable siblings.
          // Legacy Google responses may carry a title without a link. Keep that contract.
          events = data.results.filter((r: any) => (typeof r?.url === "string" && r.url) ||
            (typeof r?.link === "string" && r.link) ||
            (id === "google" && r?.url === undefined && typeof r?.title === "string")).map((r: any) => ({
            text: clean((r.title ?? "") + " " + (r.content ?? "")),
            url: r.url || r.link, [alternateLink]: r.link,
            published: webPublication(r),
          }));
          if (data.results.length && !events.length) throw Error("Invalid search response");
          break;
        case "bluesky":
          events = data.posts.filter((p: any) => p?.uri && typeof p.record?.text === "string").map((p: any) => {
            const did = p.author?.did || p.uri.match(/^at:\/\/([^/]+)\//)?.[1];
            return {
              text: p.record.text,
              url: did ? "https://bsky.app/profile/" + encodeURIComponent(did) +
                "/post/" + encodeURIComponent(p.uri.split("/").pop()) : undefined,
              externalId: p.uri,
              published: publication(p.record.createdAt),
              author: p.author?.displayName || p.author?.handle,
              authorUrl: p.author?.handle
                ? "https://bsky.app/profile/" + encodeURIComponent(p.author.handle)
                : undefined,
            };
          });
          break;
        case "mastodon":
          events = data.filter((s: any) => s && !s.reblog && !s.account?.bot &&
            (!s.visibility || s.visibility === "public")).map((s: any) => ({
            text: clean(s.content),
            url: s.url || (s.uri?.startsWith("https://") ? s.uri : undefined),
            externalId: s.uri,
            published: publication(s.created_at),
            author: s.account?.display_name || s.account?.acct,
            authorUrl: s.account?.url,
          }));
          break;
        case "lemmy":
          events = [...list(data.posts), ...list(data.comments)].flatMap(({ post, comment, creator }: any) => {
            const entry = comment ?? post;
            if (!entry || entry.deleted || entry.removed || creator?.bot_account || creator?.deleted) return [];
            return [{
              text: comment ? comment.content : [entry.name, entry.body].filter(Boolean).join(" "),
              url: entry.ap_id,
              externalId: entry.ap_id,
              published: publication(entry.published),
              author: creator?.display_name || creator?.name,
              authorUrl: creator?.actor_id,
            }];
          });
          break;
        case "tavily":
          events = data.results.map((r: any) => ({
            text: r.title + " " + (r.content ?? ""),
            url: r.url,
            published: webPublication(r),
          }));
          break;
        case "threads":
          events = data.data.map((p: any) => ({
            text: p.text,
            url: p.permalink,
            externalId: p.id,
            published: p.timestamp,
          }));
          break;
        case "exa":
          events = data.results.map((r: any) => ({
            text: r.title + " " + (r.text ?? list(r.highlights).join(" ")),
            url: r.url,
            published: webPublication(r),
            author: r.author,
          }));
          break;
        case "serpapi":
        case "searchapi":
          events = list(data.organic_results).map((r: any) => ({
            text: r.title + " " + (r.snippet ?? ""),
            url: r.link || r.url, [alternateLink]: r.url,
            published: webPublication(r),
          }));
          break;
        case "you":
          events = list(data.results?.web).map((r: any) => ({
            text: [r.title, r.description, ...list(r.snippets)].join(" "),
            url: r.url,
            published: webPublication(r) ?? publication(r.page_age),
          }));
          break;
        case "jina":
          events = list(data.data).map((r: any) => ({
            text: r.title + " " + (r.description ?? "") + " " + (r.content ?? ""),
            url: r.url,
            published: webPublication(r) ?? publication(r.date),
          }));
          break;
        case "firecrawl":
          events = list(data.data?.web ?? data.data).map((r: any) => ({
            text: r.title + " " + (r.description ?? r.markdown ?? ""),
            url: r.url,
            published: webPublication(r),
          }));
          break;
        case "crawl4ai":
          events = list(data.rows).map((r: any) => ({
            text: r.title + " " + (r.snippet ?? ""),
            url: r.url,
            published: webPublication(r),
          }));
          break;
        case "contextdev":
          events = list(data.results).map((r: any) => ({
            text: r.title + " " + (r.description ?? "") + " " + list(r.highlights).join(" "),
            url: r.url,
            published: webPublication(r),
          }));
          break;
        case "hackernews":
          // A comment's own words only: the thread title was written by someone else.
          events = data.hits.map((h: any) => ({
            text: h.comment_text ? clean(h.comment_text) : clean(h.title) + " " + clean(h.story_text),
            url: "https://news.ycombinator.com/item?id=" + h.objectID,
            externalId: h.objectID,
            published: h.created_at,
            author: h.author,
            authorUrl: h.author ? "https://news.ycombinator.com/user?id=" + encodeURIComponent(h.author) : undefined,
          }));
          break;
        case "stackexchange":
          events = data.items.map((q: any) => ({
            text: clean(q.title) + " " + clean(q.body),
            url: q.link,
            externalId: String(q.question_id),
            published: new Date(q.creation_date * 1000).toISOString(),
            author: clean(q.owner?.display_name),
            authorUrl: q.owner?.link,
          }));
          break;
        case "apifyfb":
          events = list(data).map((p: any) => ({
            text: p.postText,
            url: p.url,
            externalId: p.postId,
            // Unix milliseconds. An unreadable or future value must not fail the whole run.
            published: publication(p.timestamp),
            author: p.author?.name,
            authorUrl: p.author?.profileUrl,
          }));
          break;
        case "apifyli":
          events = list(data).map((p: any) => ({
            text: p.content,
            url: p.linkedinUrl,
            externalId: p.id,
            published: publication(p.postedAt?.date ?? p.postedAt?.timestamp),
            author: p.author?.name,
            authorUrl: p.author?.linkedinUrl,
          }));
          break;
        case "apifyxs":
          // A numeric JSON id above 2^53 is already corrupted, so only string ids identify a post.
          events = list(data).filter((t: any) => typeof t?.id === "string" && /^[1-9][0-9]{0,24}$/.test(t.id)).map((t: any) => {
            const handle = typeof t.authorUsername === "string" && /^\w{1,15}$/.test(t.authorUsername)
              ? t.authorUsername : undefined;
            return {
              text: t.text,
              url: "https://x.com/" + (handle ?? "i/web") + "/status/" + t.id,
              externalId: t.id,
              published: tweetTime(t.id, t.createdUtc),
              author: t.authorName || handle,
              authorUrl: handle ? "https://x.com/" + handle : undefined,
            };
          });
          break;
        case "apifyig":
          events = list(data).filter((p: any) => typeof p?.shortCode === "string" &&
            /^[\w-]{5,40}$/.test(p.shortCode)).map((p: any) => {
            const handle = typeof p.ownerUsername === "string" && /^[\w.]{1,30}$/.test(p.ownerUsername)
              ? p.ownerUsername : undefined;
            return {
              text: p.caption,
              url: "https://www.instagram.com/p/" + p.shortCode + "/",
              externalId: typeof p.id === "string" && /^\d{1,30}$/.test(p.id) ? p.id : p.shortCode,
              // Without details the actor estimates the upload time. Keep those rows undated.
              published: p.hasDetails === true ? publication(p.timestamp) : undefined,
              author: p.ownerFullName || handle,
              authorUrl: handle ? "https://www.instagram.com/" + handle + "/" : undefined,
            };
          });
          break;
        case "apifyx":
          events = list(data).map((t: any) => ({
            text: t.text,
            url: t.url,
            externalId: t.id,
            published: t.createdAt && !isNaN(Date.parse(t.createdAt)) ? new Date(t.createdAt).toISOString() : undefined,
            author: t.author?.name || t.author?.userName,
            authorUrl: t.author?.userName ? "https://x.com/" + encodeURIComponent(t.author.userName) : undefined,
          }));
          break;
        case "reddit":
          events = data.data.children.map(({ data: p }: any) => ({
            text: p.title + " " + (p.selftext || ""),
            externalId: p.name,
            url: "https://www.reddit.com" + p.permalink,
            published: new Date(p.created_utc * 1000).toISOString(),
            author: p.author,
            authorUrl:
              p.author && p.author !== "[deleted]"
                ? "https://www.reddit.com/user/" + encodeURIComponent(p.author)
                : undefined,
          }));
          break;
        case "telegram":
          events = data.result
            .filter(
              // Media and service updates still advance the update offset.
              (p: any) => String(p?.message?.chat?.id) === env.TELEGRAM_CHAT_ID &&
                typeof p.message.text === "string" && p.message.text.trim().length >= 4 &&
                Number.isSafeInteger(p.message.date) && p.message.date > 0 &&
                p.message.date * 1000 <= Date.now(),
            )
            .map((p: any) => ({
              text: p.message.text,
              externalId: String(p.update_id),
              published: new Date(p.message.date * 1000).toISOString(),
            }));
          break;
        default:
          events = list(data);
      }
    // Any search engine can relay another provider's navigation links.
    // Recover the real host before applying publication limits or deduplication.
    if (webEngines.includes(id)) {
      events = events.flatMap(row => {
        if (!row || typeof row !== "object") return [];
        const url = searchLink(row.url, row[alternateLink]);
        return url === null ? [] : [{ ...row, url }];
      });
    }
    const items = events
      .slice(0, 50)
      // APIs send null or "" for missing fields; the schema wants them absent.
      .map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v != null && v !== "")))
      .map((x: any) => itemSchema.safeParse({ ...x, text: x.text?.slice(0, 6000), published: x.published && String(x.published).slice(0, 50) }))
      .flatMap((x) => (x.success ? [x.data] : []));
    if (events.length && !items.length && !(["search", "google"].includes(id) &&
        Array.isArray(data?.results) && events.every(row => row.published === "invalid")))
      throw Error("Invalid source format");
    return items;
  }
  return {
    initialize() {
      stats = { items: 0, ms: 0 };
    },
    validateConfiguration: () => !missing(id).length,
    healthCheck: () => id === "apifyx" ? "Discontinued" : missing(id).length ? "Credentials missing" : "Ready",
    fetch: get,
    normalize,
    checkpoint: () => next,
    getMetrics: () => stats,
    shutdown() {
      next = undefined;
    },
    async discover(q) {
      const t = performance.now();
      check(this.validateConfiguration(), "Source configuration missing");
      const service = meter(id);
      if (id === "tavily" && env.TAVILY_PACE_FREE === "true") await tavilyAllowance();
      // Verify the plan and pace before a skipped run can consume a monthly run slot.
      const budget = actors[id] ? await pacedActor(id) : undefined;
      if (service) check(await reserveSearch(id, service), "Source quota exhausted");
      let base = "",
        body: any,
        params: Record<string, string> = {},
        headers: Record<string, string> = {
          "User-Agent": "ETC-intelligence/1.0",
        };
      const token = (s: string) => {
        headers.Authorization = "Bearer " + s;
      };
      const sidecar =
        scraped.includes(id) || (id === "reddit" && !!env.REDDIT_SESSION && !!env.SCRAPERS_URL);
      if (sidecar) {
        base = env.SCRAPERS_URL + "/search";
        params = { source: id, q: q.phrase, lang: q.lang };
      } else if (id === "google" && meter(id)) {
        if (meter(id) === "serper") {
          base = "https://google.serper.dev/search";
          headers["X-API-KEY"] = env.SERPER_API_KEY!;
          // Serper's free plan rejects site: operators with HTTP 400.
          body = { q: q.phrase, tbs: "qdr:w", num: 20 };
        } else {
          base = "https://app.scrapingbee.com/api/v1/store/google";
          params = { api_key: env.SCRAPINGBEE_API_KEY!, search: q.phrase, nb_results: "20" };
        }
      } else if (feeds.includes(id)) {
        base = env[id.toUpperCase() + "_URL"]!;
        check(
          env.ALLOWED_FEED_HOSTS?.split(",").includes(new URL(base).hostname),
          "Host not approved",
        );
      } else
        switch (id) {
          case "facebook":
            check(
              /^v\d+\.\d+$/.test(env.META_GRAPH_VERSION!) &&
                /^\d+$/.test(env.FACEBOOK_PAGE_ID!),
            );
            base =
              "https://graph.facebook.com/" +
              env.META_GRAPH_VERSION +
              "/" +
              env.FACEBOOK_PAGE_ID +
              "/posts";
            params = {
              fields:
                "permalink_url,comments.limit(25){id,message,created_time,permalink_url}",
              limit: "10",
            };
            token(env.FACEBOOK_PAGE_TOKEN!);
            break;
          case "mastodon":
            // Public hashtag timeline: no account needed. Phrases for this source are hashtags.
            base =
              "https://mastodon.social/api/v1/timelines/tag/" +
              encodeURIComponent(q.phrase);
            params = { limit: "40" };
            break;
          case "lemmy":
            base = "https://lemmy.world/api/v3/search";
            params = { q: q.phrase, type_: "All", sort: "New", limit: "25" };
            break;
          case "bluesky":
            params = { q: q.phrase, sort: "latest", limit: "50", since: socialSince().toISOString() };
            // Without an app password, search runs on the public AppView (no login, no paging).
            if (!env.BLUESKY_APP_PASSWORD || !env.BLUESKY_HANDLE) {
              base = "https://api.bsky.app/xrpc/app.bsky.feed.searchPosts";
              break;
            }
            base = "https://bsky.social/xrpc/app.bsky.feed.searchPosts";
            token(
              (
                await post("https://bsky.social/xrpc/com.atproto.server.createSession", {
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    identifier: env.BLUESKY_HANDLE,
                    password: env.BLUESKY_APP_PASSWORD,
                  }),
                })
              ).accessJwt,
            );
            break;
          case "instagram":
            check(
              /^v\d+\.\d+$/.test(env.META_GRAPH_VERSION!) &&
                /^\d+$/.test(env.INSTAGRAM_MEDIA_ID!),
            );
            base =
              "https://graph.instagram.com/" +
              env.META_GRAPH_VERSION +
              "/" +
              env.INSTAGRAM_MEDIA_ID +
              "/comments";
            params = { fields: "id,text,timestamp", limit: "25" };
            token(env.INSTAGRAM_TOKEN!);
            break;
          case "google":
          case "search":
            base = env.SEARX_URL!;
            params = { q: id === "search" ? socialQuery(q.phrase) : q.phrase, language: q.lang, format: "json", time_range: "week" };
            if (id === "google") params.engines = "google";
            break;
          case "reddit":
            base = "https://oauth.reddit.com/search";
            params = { q: q.phrase, sort: "new", limit: "25", t: "week" };
            headers["User-Agent"] =
              env.REDDIT_USER_AGENT || "etc-lead-intelligence/1.0";
            token(
              (
                await post("https://www.reddit.com/api/v1/access_token", {
                  headers: {
                    "User-Agent": headers["User-Agent"],
                    "Content-Type": "application/x-www-form-urlencoded",
                    Authorization:
                      "Basic " +
                      Buffer.from(
                        env.REDDIT_CLIENT_ID + ":" + env.REDDIT_CLIENT_SECRET,
                      ).toString("base64"),
                  },
                  body: "grant_type=client_credentials",
                })
              ).access_token,
            );
            break;
          case "threads":
            base = "https://graph.threads.net/v1.0/keyword_search";
            params = {
              q: q.phrase,
              search_type: "RECENT",
              fields: "id,text,permalink,timestamp",
            };
            token(env.THREADS_TOKEN!);
            break;
          case "tavily":
            base = "https://api.tavily.com/search";
            token(env.TAVILY_API_KEY!);
            body = { query: q.phrase, max_results: 20, time_range: "week",
            search_depth: "basic", auto_parameters: false, exclude_domains: ["youtube.com","youtu.be"] };
            break;
          case "exa":
            base = "https://api.exa.ai/search";
            headers["x-api-key"] = env.EXA_API_KEY!;
            body = {
              query: q.phrase,
              type: "auto",
              numResults: 10,
              startPublishedDate: webSince().toISOString(),
              contents: { text: { maxCharacters: 1500 } },
            };
            break;
          case "serpapi": {
            const engine = serpEngines[Math.floor(Date.now() / 3600000) % serpEngines.length];
            base = "https://serpapi.com/search.json";
            params = { engine, api_key: env.SERPAPI_API_KEY!, [engine === "yahoo" ? "p" : "q"]: socialQuery(q.phrase) };
            if (engine === "google") params.tbs = "qdr:w";
            if (engine === "duckduckgo") params.df = "w";
            break;
          }
          case "searchapi":
            base = "https://www.searchapi.io/api/v1/search";
            params = { engine: "google", q: socialQuery(q.phrase), time_period: "last_week", api_key: env.SEARCHAPI_API_KEY! };
            break;
          case "you":
            base = "https://ydc-index.io/v1/search";
            headers["X-API-Key"] = env.YOU_API_KEY!;
            params = { query: q.phrase, count: "20", freshness: webSince().toISOString().slice(0, 10) + "to" + new Date().toISOString().slice(0, 10) };
            break;
          case "jina":
            base = "https://s.jina.ai/";
            token(env.JINA_API_KEY!);
            headers.Accept = "application/json";
            headers["X-Respond-With"] = "no-content";
            params = { q: q.phrase };
            break;
          case "firecrawl":
            base = "https://api.firecrawl.dev/v2/search";
            token(env.FIRECRAWL_API_KEY!);
            body = { query: socialQuery(q.phrase), limit: 10, tbs: "qdr:w" };
            break;
          case "crawl4ai":
            base = "https://api.crawl4ai.com/tools/search";
            token(env.CRAWL4AI_API_KEY!);
            body = { q: q.phrase };
            break;
          case "contextdev":
            base = "https://api.context.dev/v1/search";
            token(env.CONTEXT_DEV_API_KEY!);
            body = { query: q.phrase, limit: 20 };
            break;
          case "hackernews":
            base = "https://hn.algolia.com/api/v1/search_by_date";
            params = {
              query: q.phrase,
              tags: "(story,comment)",
              hitsPerPage: "30",
              numericFilters: "created_at_i>=" + Math.floor(+socialSince() / 1000),
            };
            break;
          case "stackexchange":
            // English Language Learners: the people asking are learners themselves.
            base = "https://api.stackexchange.com/2.3/search/advanced";
            params = {
              q: q.phrase,
              site: "ell",
              order: "desc",
              sort: "creation",
              filter: "withbody",
              pagesize: "25",
              fromdate: String(Math.floor(+socialSince() / 1000)),
            };
            break;
          case "apifyfb":
          case "apifyli":
          case "apifyx":
          case "apifyxs":
          case "apifyig":
            await reserveActor(budget!.used, budget!.cap, Math.ceil(actorCost[id].limit * 100));
            base = "https://api.apify.com/v2/acts/" + actors[id] + "/run-sync-get-dataset-items";
            // A run can never spend more than its limit (at most 10 cents), even if the actor misbehaves.
            base += "?timeout=100&maxTotalChargeUsd=" + actorCost[id].limit;
            token(env.APIFY_TOKEN!);
            body = actorInput(id, q);
            break;
          case "telegram":
            check(/^[\d]+:[\w-]+$/.test(env.TELEGRAM_BOT_TOKEN!));
            base =
              "https://api.telegram.org/bot" +
              env.TELEGRAM_BOT_TOKEN +
              "/getUpdates";
            params = { limit: "25", offset: q.checkpoint || "0" };
            break;
          default:
            throw Error("Import only");
        }
      const url = new URL(base);
      for (const [key, value] of Object.entries(params))
        url.searchParams.set(key, value);
      // The bundled SearXNG container is a fixed internal address, so it skips the public-endpoint guard.
      const raw =
        body !== undefined
          ? // JSON POST APIs live on fixed vendor hosts set above, never user-supplied URLs.
            JSON.stringify(
              await post(
                base,
                { headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) },
                actors[id] ? 115000 : 30000,
              ),
            )
          : sidecar || (["search", "google"].includes(id) && url.hostname === "searxng")
              ? // Fixed internal containers skip the public-endpoint guard; browser scrapers can be slow.
                await (async () => {
                  const signal = AbortSignal.timeout(sidecar ? 170000 : 20000);
                  try {
                    const r = await fetch(url, { redirect: "error", signal });
                    checkResponse(r);
                    return await r.text();
                  } catch (error) {
                    if (signal.aborted) throw Error("Source timeout");
                    if (error instanceof ProviderHttpError) throw error;
                    throw Error("Local source unavailable");
                  }
                })()
              : await this.fetch(url, headers);
      let data;
      try {
        data = feeds.includes(id) ? raw : JSON.parse(raw);
      } catch {
        throw Error("Invalid source JSON");
      }
      if (["search", "google"].includes(id) && url.hostname === "searxng") await resolveGoogleLinks(data);
      let items = normalize(data);
      // ScrapingBee has no week filter on this endpoint. Require a date.
      if (id === "google" && meter(id) === "scrapingbee")
        items = items.filter((x) => !!x.published);
      if (id === "telegram")
        next = data.result.length
          ? String(data.result.at(-1).update_id + 1)
          : q.checkpoint;
      else if (webEngines.includes(id) || ["fbsearch", "fbgroups", "bluesky", "mastodon", "lemmy", "reddit", "apifyxs", "apifyig"].includes(id)) {
        const page = ranked(items, q.checkpoint);
        items = page.unseen;
        next = page.checkpoint;
      } else {
        const key = (e: Item) => e.externalId || e.url;
        next = items.length ? key(items[0]) : q.checkpoint;
        const index = q.checkpoint
          ? items.findIndex((e) => key(e) === q.checkpoint)
          : -1;
        // Hashtag feeds are ranked. Older pinned results can precede new posts.
        if (index >= 0 && id !== "ighashtags") items = items.slice(0, index);
      }
      stats = { items: items.length, ms: Math.round(performance.now() - t) };
      return { items, checkpoint: next };
    },
  };
}
