import type { Item } from "./intent.ts";

export const DAY_MS = 86_400_000;
export const SOCIAL_DAYS = 7;
export const WEB_DAYS = 14;
export const social = [
  "bluesky", "mastodon", "lemmy", "reddit", "x", "xcommunity", "apifyx", "apifyxs", "apifyig", "apifyli", "apifyfb", "apifyrd", "apifyrs", "apifyfg", "fbsearch",
  "fbgroups", "ighashtags", "instagram", "facebook", "threads", "telegram", "hackernews", "stackexchange", "wordreference",
];
// Only verified week filters can substitute for a missing web date.
const weekFiltered = ["google", "search", "duckduckgo", "serpapi", "searchapi", "tavily", "firecrawl"];
const socialHost = /(^|\.)(?:facebook\.com|fb\.com|instagram\.com|threads\.(?:net|com)|x\.com|twitter\.com|bsky\.app|reddit\.com|redd\.it|linkedin\.com|t\.me|telegram\.me|mastodon\.social|lemmy\.world|lemmy\.ml|news\.ycombinator\.com|stackexchange\.com|tiktok\.com)\.?$/i;
const excludedHost = /(^|\.)(?:youtube\.com|youtu\.be)\.?$/i;
export const webEngines = ["google", "search", "duckduckgo", "serpapi", "searchapi", "you", "jina", "firecrawl", "crawl4ai", "contextdev", "tavily", "exa"];

// A social URL has the tighter deadline regardless of how it reached us.
export function ageLimit(source: string, url?: string) {
  if (source === "youtube") return 0;
  if (url) {
    try {
      const host = new URL(url).hostname;
      if (excludedHost.test(host)) return 0;
      if (socialHost.test(host) || /^\/(?:@[^/]+|users\/[^/]+\/statuses)\/\d+\/?$/i.test(new URL(url).pathname))
      return SOCIAL_DAYS;
    } catch { return 0; }
  }
  return social.includes(source) ? SOCIAL_DAYS : WEB_DAYS;
}

export function fresh(source: string, x: Item, now = Date.now()) {
  const days = ageLimit(source, x.url);
  if (!days) return false;
  // A past-week search stands in for a missing date, social posts included.
  if (x.published === undefined)
    return weekFiltered.includes(source) || (days === WEB_DAYS && ["manual", "csv", "owned", "inbound"].includes(source));
  const t = Date.parse(x.published);
  return Number.isFinite(t) && t <= now && now - t <= days * DAY_MS;
}
