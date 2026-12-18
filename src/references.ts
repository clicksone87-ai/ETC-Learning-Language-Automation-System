// Explicit resource lookups only. These results are deliberately incompatible
// with Item: neither an index capture nor a report is an enquiry or a post date.
import { safeGet } from "./adapters.ts";
import { ProviderHttpError } from "./http.ts";
import { canonical, library } from "./intent.ts";

export const referenceSources = ["gdelt", "wikipedia", "archive", "commoncrawl"] as const;
export type ReferenceSource = (typeof referenceSources)[number];
export type Reference = { title: string; url: string };
const limit = 5;
const headers = {
  "User-Agent": "ETC-ResourceBot/1.0 (https://www.evolvingtheconversation.com)",
  Accept: "application/json",
};
const waits = new Map<ReferenceSource, number>();

function invalid(): never {
  throw Error("Unexpected resource response");
}
function json(raw: string) {
  try {
    return JSON.parse(raw);
  } catch {
    // JSON.parse errors can otherwise include excerpts of untrusted responses.
    return invalid();
  }
}

// Common Crawl has a URL index, not a keyword search. Look up one fixed
// educational page and return its live URL only if the current index lists it.
// Never accept a target host from the caller, follow a cdx-api link or load WARCs.
const sites: [RegExp, string, string][] = [
  [/\bielts\b|雅思|ايلتس|آيلتس/i, "IELTS", "ielts.org/"],
  [/\btoefl\b|托福|토플/i, "TOEFL", "www.ets.org/toefl.html"],
  [/\btoeic\b/i, "TOEIC", "www.ets.org/toeic.html"],
  [/\bcelpip\b/i, "CELPIP", "www.celpip.ca/"],
  [/\bpte\b/i, "Pearson PTE", "www.pearsonpte.com/"],
  [/\bcambridge\b/i, "Cambridge English", "www.cambridgeenglish.org/"],
  [/.*/, "British Council LearnEnglish", "learnenglish.britishcouncil.org/"],
];

async function indexedSite(phrase: string, read: (u: URL) => Promise<string>): Promise<Reference[]> {
  const [, title, site] = sites.find(([match]) => match.test(phrase))!;
  const collections = json(await read(new URL("https://index.commoncrawl.org/collinfo.json")));
  const id = Array.isArray(collections) && collections[0]?.id;
  if (typeof id !== "string" || !/^CC-MAIN-20\d\d-\d\d$/.test(id)) invalid();
  const url = new URL("https://index.commoncrawl.org/" + id + "-index");
  url.search = new URLSearchParams({ url: site, output: "json", limit: String(limit) }).toString();
  let raw: string;
  try {
    raw = await read(url);
  } catch (error) {
    if (error instanceof ProviderHttpError && error.status === 404) return [];
    throw error;
  }
  const target = "https://" + site;
  for (const line of raw.trim().split("\n", limit)) {
    if (!line) continue;
    const row = json(line);
    if (row?.status === "200" && row.mime === "text/html" && row.url === target)
      return [{ title, url: target }];
  }
  return [];
}

function article(value: unknown) {
  if (typeof value !== "string" || value.length > 1600) return;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !canonical(value) || /\.(?:local|localhost|internal|onion)\.?$/i.test(url.hostname)) return;
    // Drop trackers and never return opaque query credentials or a fragment.
    url.hash = url.search = "";
    return url.href;
  } catch { return; }
}

export async function referenceSearch(
  source: ReferenceSource, query: { phrase: string; lang: string }, get = safeGet,
): Promise<Reference[]> {
  const phrase = query.phrase.normalize("NFC").trim();
  const lang = query.lang.toLowerCase().split("-")[0];
  if (!referenceSources.includes(source) || !library.some(([id]) => id === lang) ||
      !/^[\p{L}\p{M}\p{N} '’-]{2,100}$/u.test(phrase) || !/\p{L}/u.test(phrase) ||
      (phrase.match(/\p{N}/gu)?.length ?? 0) > 4) throw Error("Use a public resource topic and supported language");
  const signal = AbortSignal.timeout(20_000);
  const failed = (error: unknown): never => {
    if (get === safeGet && error instanceof ProviderHttpError && [401, 402, 403, 407, 429, 451, 503].includes(error.status)) {
      const floor = error.status === 503 ? 30 : 1440;
      waits.set(source, Math.max(waits.get(source) ?? 0, Date.now() + floor * 60_000, error.retryAt?.getTime() ?? 0));
    }
    throw error;
  };
  const read = async (url: URL) => {
    if (get === safeGet && (waits.get(source) ?? 0) > Date.now()) throw Error("Resource on cooldown");
    try {
      return await get(url, headers, 12_000, signal);
    } catch (error) {
      return failed(error);
    }
  };
  if (source === "commoncrawl") return indexedSite(phrase, read);
  const url = new URL({
    gdelt: "https://api.gdeltproject.org/api/v2/doc/doc",
    wikipedia: "https://" + lang + ".wikipedia.org/w/api.php",
    archive: "https://archive.org/advancedsearch.php",
  }[source]);
  if (source === "gdelt") {
    url.search = new URLSearchParams({
      query: '"' + phrase + '"', mode: "artlist", format: "json", timespan: "14d",
      maxrecords: String(limit), sort: "datedesc",
    }).toString();
  } else if (source === "wikipedia") {
    url.search = new URLSearchParams({
      action: "query", list: "search", srsearch: phrase, srnamespace: "0", srlimit: String(limit),
      srprop: "", srinfo: "", format: "json", formatversion: "2", maxlag: "5",
    }).toString();
  } else {
    url.search = new URLSearchParams({
      q: 'title:("' + phrase + '") AND mediatype:(texts OR audio)', output: "json", rows: String(limit),
    }).toString();
    url.searchParams.append("fl[]", "title");
    url.searchParams.append("fl[]", "identifier");
  }
  const body = json(await read(url));
  if (body?.error?.code === "ratelimited") failed(new ProviderHttpError(429));
  if (body?.error?.code === "maxlag") failed(new ProviderHttpError(503));
  const rows = source === "gdelt" ? body?.articles : source === "wikipedia" ? body?.query?.search : body?.response?.docs;
  if (!Array.isArray(rows) || body.error) invalid();
  const links = new Map<string, Reference>();
  for (const row of rows.slice(0, limit)) {
    if (typeof row?.title !== "string") continue;
    const title = row.title.replace(/\s+/g, " ").trim().slice(0, 200);
    if (!title || /[<>@]|\d{7}/.test(title)) continue;
    let link: string | undefined;
    if (source === "gdelt") link = article(row.url);
    else if (source === "wikipedia" && row.ns === 0 && Number.isSafeInteger(row.pageid) && row.pageid > 0)
      link = url.origin + "/?curid=" + row.pageid;
    else if (source === "archive" && typeof row.identifier === "string" && /^[\w-][\w.-]{0,99}$/.test(row.identifier))
      link = url.origin + "/details/" + row.identifier;
    if (link && !links.has(link)) links.set(link, { title, url: link });
  }
  return [...links.values()];
}
