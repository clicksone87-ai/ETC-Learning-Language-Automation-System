// Company prospects: free OpenStreetMap places (Overpass API) plus each
// company's own homepage and one contact/about page. Owner authorised this
// B2B lane on 19 Dec 2026. Only role or on-domain business addresses that a
// company publishes are kept; suppression is rechecked before every write.
import https from "node:https";
import { parsePhoneNumberFromString, type CountryCode } from "libphonenumber-js";
import { publicEndpoint } from "./adapters.ts";
import { emailAddress } from "./contacts.ts";
import { check, enqueue, one, rows, type DB } from "./db.ts";
import { canonical, norm, sha } from "./intent.ts";
import type { Parts } from "./writer.ts";

export const UA = "ETC-CompanyProspects/1.0 (+https://www.evolvingtheconversation.com)";
export const DAILY_PROSPECTS = 250;
// Live 19 Dec: about half of mapped sites refuse, time out or no longer exist, so check 60 per batch.
const BATCH = 60, CONCURRENCY = 10, PAGE_BYTES = 1_000_000, PER_AREA = 3000;

// Countries where English is not the first language. Category tags are OSM keys.
export const countries = [
  "MX", "BR", "AR", "CO", "CL", "PE", "EC", "UY", "CR", "PA", "DO", "GT",
  "ES", "PT", "FR", "IT", "DE", "NL", "BE", "PL", "CZ", "RO", "GR", "HU", "AT", "CH", "BG", "HR",
  "TR", "AE", "SA", "QA", "KW", "OM", "JO", "EG",
  "TH", "VN", "ID", "MY", "KH",
  "MA", "TN", "SN", "CI", "CM", "AO", "MZ",
];
export const categories: Record<string, { label: string; plural: string; tags: string[] }> = {
  hotel: { label: "hotel", plural: "hotels", tags: ['["tourism"="hotel"]'] },
  travel: { label: "travel agency", plural: "travel agencies", tags: ['["shop"="travel_agency"]', '["office"="travel_agent"]'] },
  it: { label: "IT and software company", plural: "IT and software companies", tags: ['["office"~"^(it|software)$"]'] },
  callcentre: { label: "call centre", plural: "call centres", tags: ['["office"~"^(call_cent(er|re)|outsourcing)$"]'] },
  airline: { label: "airline office", plural: "airline offices", tags: ['["office"="airline"]'] },
  logistics: { label: "logistics company", plural: "logistics companies", tags: ['["office"~"^(logistics|freight_forwarder|courier)$"]'] },
  recruitment: { label: "recruitment agency", plural: "recruitment agencies", tags: ['["office"="employment_agency"]'] },
  trade: { label: "import and export company", plural: "import and export companies", tags: ['["office"~"^(import_export|trade)$"]', '["shop"="wholesale"]'] },
  hospital: { label: "hospital", plural: "hospitals", tags: ['["amenity"="hospital"]'] },
};
const region = new Intl.DisplayNames(["en"], { type: "region" });
export const countryName = (iso: string) => region.of(iso) ?? iso;

export type Place = {
  domain: string; name: string; category: string; country: string; website: string;
  city?: string; osm_ref?: string; osm_email?: string; osm_phone?: string; synthetic?: boolean;
};
export type Page = { status: number; type: string; body: string; url: string };
export type Net = {
  endpoint: (u: URL, signal?: AbortSignal) => Promise<string>;
  hop: (u: URL, address: string, signal: AbortSignal, limit: number) => Promise<Page & { location?: string }>;
  overpass: (query: string) => Promise<any[]>;
};

// Platforms and booking sites are not the company's own website.
const platform = /(^|\.)(facebook|fb|instagram|linkedin|twitter|x|tiktok|youtube|wa|whatsapp|t|linktr|booking|tripadvisor|airbnb|expedia|hotels|google|goo|bit|tinyurl|wikipedia|vk|ok|yelp|foursquare)\.[a-z.]+$/i;
export function website(raw?: string) {
  const first = raw?.split(";")[0].trim();
  if (!first) return;
  try {
    const u = new URL(/^https?:\/\//i.test(first) ? first.replace(/^http:/i, "https:") : "https://" + first);
    if (u.protocol !== "https:" || u.port || u.username || platform.test(u.hostname) || !canonical(u.href)) return;
    return { url: u.origin + u.pathname, domain: u.hostname.toLowerCase().replace(/^www\./, "") };
  } catch { return; }
}
// Names go into drafts. Keep plain words and refuse text the writer would reject.
export function cleanName(raw?: string) {
  const name = (raw ?? "").replace(/[^\p{L}\p{M}\p{N} &'.,-]+/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60).trim();
  return name.length >= 2 && !/guarantee|discount|undefined|\d{6}/i.test(name) ? name : undefined;
}
export function overpassQuery(country: string, category: string) {
  check(countries.includes(country) && Object.hasOwn(categories, category), "Unknown area");
  const sets = categories[category].tags.map(t => `nwr(area.a)${t}[~"^(contact:)?website$"~"."];`);
  return `[out:json][timeout:80];area["ISO3166-1"="${country}"][admin_level=2]->.a;(${sets.join("")});out tags ${PER_AREA};`;
}
export function places(elements: any[], country: string, category: string, synthetic = false): Place[] {
  const out = new Map<string, Place>();
  for (const e of elements) {
    const t = e?.tags ?? {};
    const site = website(t.website ?? t["contact:website"]), name = cleanName(t.name);
    if (!site || !name || out.has(site.domain)) continue;
    out.set(site.domain, {
      domain: site.domain, name, category, country, website: site.url, synthetic,
      city: cleanName(t["addr:city"]), osm_ref: e.type + "/" + e.id,
      osm_email: t.email ?? t["contact:email"], osm_phone: t.phone ?? t["contact:phone"],
    });
  }
  return [...out.values()];
}

const emailToken = /(?<![\w.+-])[a-z0-9._+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,24}(?![\w-])/gi;
// Same rule as the channels view, so a stored address is never silently blocked.
const deliverable = /^(?!\.)(?!.*\.\.)[a-z0-9_'+.-]*[a-z0-9_+-]@([a-z0-9][a-z0-9-]*\.)+[a-z]{2,}$/;
const blockedLocal = /^(no-?reply|do-?not-?reply|noreply|privacy|dpo|gdpr|rgpd|lgpd|abuse|postmaster|hostmaster|webmaster|unsubscribe|bounce|mailer-daemon|test|example|your-?email|name|email)$/;
const blockedDomain = /(^|\.)(example\.[a-z]+|domain\.com|email\.com|test\.com|sentry\.io|sentry-next\.wixpress\.com|wixpress\.com|yourdomain\.com|mysite\.com)$/;
const role = /^(info|contact|contacto|contato|kontakt|contatti|hello|hola|ola|office|admin|administracion|hr|rh|rrhh|people|jobs|careers?|recruit(ment|ing)?|recrutement|empleo|talent|training|formacion|formation|learning|sales|ventas|vendas|commercial|comercial|reservations?|reservas|reception|recepcion|booking|bookings|enquiries|inquiries|mail|secretaria|marketing|support|service|servicios|atendimento|clientes|customer(service)?|general|operations|ops)([._-].*)?$/;
const entities: Record<string, string> = { amp: "&", commat: "@", nbsp: " ", period: ".", lt: "<", gt: ">", quot: '"' };
export function pageText(html: string) {
  return html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&(#\d{1,6}|#x[0-9a-f]{1,5}|[a-z]+);/gi, (m, e: string) => e[0] === "#"
      ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1)))
      : entities[e.toLowerCase()] ?? m);
}
function cleanEmail(raw: string) {
  let email: string;
  try { email = decodeURIComponent(raw); } catch { return; }
  email = email.trim().replace(/^[.,;:]+|[.,;:]+$/g, "").toLowerCase();
  const [local, domain] = email.split("@");
  if (!domain || !deliverable.test(email) || !emailAddress.safeParse(email).success || local.length > 64 ||
      blockedLocal.test(local) || blockedDomain.test(domain) || /\.(png|jpe?g|gif|webp|svg|css|js|ico)$/.test(email)) return;
  return email;
}
// Published addresses only: mailto links and visible text. Obfuscated or
// script-protected addresses are a request not to harvest them, so skip them.
export function extractEmails(html: string) {
  const found = new Set<string>();
  for (const m of html.matchAll(/href\s*=\s*["']\s*mailto:([^"'?]+)/gi))
    for (const part of m[1].split(",")) { const e = cleanEmail(part); if (e) found.add(e); }
  for (const m of pageText(html).matchAll(emailToken)) { const e = cleanEmail(m[0]); if (e) found.add(e); }
  return [...found];
}
export function phone(raw: string | undefined, country: string) {
  const p = raw ? parsePhoneNumberFromString(raw.split(";")[0], country as CountryCode) : undefined;
  return p?.isValid() ? p.number : undefined;
}
// Best address: role address on the company's domain, then any address on its
// domain, then a role address elsewhere (small firms often use free mail).
// A personal address on another domain is never used.
export function pickEmail(emails: string[], domains: string[]) {
  const ranked = emails.map(email => {
    const [local, host] = email.split("@");
    const own = domains.some(d => host === d || host.endsWith("." + d) || d.endsWith("." + host));
    return { email, role: role.test(local), own, rank: (own ? 2 : 0) + (role.test(local) ? 1 : 0) };
  }).filter(x => x.own || x.role).sort((a, b) => b.rank - a.rank);
  return ranked[0];
}
const contactHint = /contact|kontakt|contacto|contato|contatti|contactez|iletisim|iletişim|kontakty|контакт|اتصل|تواصل|lien-he|liên hệ|hubungi|ติดต่อ|联系/i;
const aboutHint = /about|sobre|quienes|quem-somos|a-propos|à propos|chi-siamo|uber-uns|über uns|hakkimizda|hakkımızda|o-nas|despre|empresa|nosotros/i;
export function contactLink(html: string, base: string) {
  const host = new URL(base).hostname.replace(/^www\./, "");
  const links: { url: string; score: number }[] = [];
  for (const m of html.matchAll(/<a\b[^>]*?href\s*=\s*["']([^"'#]+)["'][^>]*>([\s\S]{0,300}?)<\/a>/gi)) {
    let u: URL;
    try { u = new URL(m[1].trim(), base); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname.replace(/^www\./, "") !== host) continue;
    u.protocol = "https:";
    u.hash = "";
    let path = u.pathname;
    try { path = decodeURI(path); } catch {}
    const hay = path + " " + pageText(m[2]);
    const score = contactHint.test(hay) ? 2 : aboutHint.test(hay) ? 1 : 0;
    if (score && u.href !== new URL(base).href) links.push({ url: u.href, score });
  }
  return links.sort((a, b) => b.score - a.score)[0]?.url;
}
// Groups for "*" or this crawler apply. shortcut: merges both groups instead of
// preferring the specific one, which can only be stricter.
export function robotsAllows(txt: string, path: string) {
  const rules: [boolean, RegExp, number][] = [];
  let applies = false, agents = false;
  for (const raw of txt.split(/\r?\n/)) {
    const m = raw.replace(/#.*/, "").trim().match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase(), value = m[2].trim();
    if (key === "user-agent") {
      if (!agents) applies = false;
      agents = true;
      if (value === "*" || /etc-?companyprospects/i.test(value)) applies = true;
      continue;
    }
    agents = false;
    if (applies && (key === "allow" || key === "disallow") && value) {
      const pattern = value.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\?\$$/, "$");
      rules.push([key === "allow", new RegExp("^" + pattern), value.length]);
    }
  }
  let best = -1, allow = true;
  for (const [ok, re, len] of rules) if (re.test(path) && (len > best || (len === best && ok))) { best = len; allow = ok; }
  return allow;
}

function hop(u: URL, address: string, signal: AbortSignal, limit: number) {
  return new Promise<Page & { location?: string }>((resolve, reject) => {
    const req = https.get(u, {
      headers: { "User-Agent": UA, Accept: "text/html,text/plain;q=0.9", "Accept-Encoding": "identity" },
      agent: false, family: 4, lookup: (_h: string, _o: any, cb: any) => cb(null, address, 4), signal,
    }, res => {
      const status = res.statusCode ?? 0, type = String(res.headers["content-type"] ?? ""),
        location = res.headers.location, url = u.href;
      if (status !== 200 || !/html|xml|text\/plain/i.test(type)) {
        res.resume();
        return resolve({ status, type, body: "", url, location });
      }
      const parts: Buffer[] = [];
      let size = 0;
      const done = () => resolve({ status, type, body: Buffer.concat(parts).toString("utf8"), url });
      res.on("data", (c: Buffer) => {
        size += c.length;
        if (size > limit) { res.destroy(); done(); } else parts.push(c);
      });
      res.on("end", done);
      res.on("error", reject);
    });
    req.on("error", reject);
  });
}
// The public instance answers "at capacity" (502/504/429) within a second when
// its queue is full; a retry seconds later usually runs. All tries share 90 s.
export const busy = (e: Error) => /^HTTP (429|502|503|504)$/.test(e.message);
async function overpass(query: string) {
  const signal = AbortSignal.timeout(90_000);
  let r: Response | undefined;
  for (const wait of [0, 4_000, 10_000, 20_000]) {
    if (wait) await new Promise(ok => setTimeout(ok, wait));
    if (signal.aborted) break;
    r = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST", redirect: "error", signal,
      headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ data: query }),
    });
    if (r.ok || !busy(Error("HTTP " + r.status))) break;
    await r.body?.cancel();
  }
  if (!r?.ok) { await r?.body?.cancel(); throw Error("HTTP " + (r?.status ?? 504)); }
  const data: any = await r.json();
  check(Array.isArray(data?.elements), "Invalid source format");
  return data.elements;
}
export const live: Net = { endpoint: publicEndpoint, hop, overpass };

// Every hop, including each redirect, must be https on a public address.
export async function guardedGet(start: URL, signal: AbortSignal, net: Pick<Net, "endpoint" | "hop"> = live, limit = PAGE_BYTES) {
  let u = start;
  for (let i = 0; i < 5; i++) {
    const address = await net.endpoint(u, signal);
    const page = await net.hop(u, address, AbortSignal.any([signal, AbortSignal.timeout(10_000)]), limit);
    if (![301, 302, 303, 307, 308].includes(page.status) || !page.location) return page;
    u = new URL(page.location, u);
  }
  throw Error("Too many redirects");
}

export type Found = { outcome: "prospect" | "no_email" | "unreachable" | "robots" | "skipped"; email?: string; page?: string; phone?: string };
export async function enrich(p: Place, signal: AbortSignal, net: Pick<Net, "endpoint" | "hop"> = live): Promise<Found> {
  try {
    const base = new URL(p.website);
    const robots = await guardedGet(new URL("/robots.txt", base), signal, net, 100_000).catch(() => undefined);
    const rules = robots?.status === 200 && /text\/plain/i.test(robots.type) ? robots.body : "";
    if (!robotsAllows(rules, base.pathname)) return { outcome: "robots" };
    const home = await guardedGet(base, signal, net);
    if (home.status !== 200 || !home.body) return { outcome: "unreachable" };
    const domains = [p.domain, new URL(home.url).hostname.replace(/^www\./, "")];
    const pages = new Map(extractEmails(home.body).map(e => [e, home.url]));
    const osm = p.osm_email && cleanEmail(p.osm_email);
    // An OpenStreetMap address is used only when it is on the company's own domain.
    if (osm && pickEmail([osm], domains)?.own && !pages.has(osm))
      pages.set(osm, "https://www.openstreetmap.org/" + p.osm_ref);
    let best = pickEmail([...pages.keys()], domains);
    let tel = phone(p.osm_phone, p.country) ?? phone(home.body.match(/href\s*=\s*["']tel:([^"']+)/i)?.[1], p.country);
    const link = !(best?.own && best.role) ? contactLink(home.body, home.url) : undefined;
    if (link && robotsAllows(rules, new URL(link).pathname)) {
      const extra = await guardedGet(new URL(link), signal, net).catch(() => undefined);
      if (extra?.status === 200) {
        for (const e of extractEmails(extra.body)) if (!pages.has(e)) pages.set(e, extra.url);
        best = pickEmail([...pages.keys()], domains);
        tel ??= phone(extra.body.match(/href\s*=\s*["']tel:([^"']+)/i)?.[1], p.country);
      }
    }
    return best ? { outcome: "prospect", email: best.email, page: pages.get(best.email), phone: tel } : { outcome: "no_email", phone: tel };
  } catch {
    return { outcome: signal.aborted ? "skipped" : "unreachable" };
  }
}

// Drafts use these parts with the English writer path. Only the cleaned
// company name, a fixed category label and a country name are interpolated.
export function companyParts(name: string, category: string, country: string): Parts {
  const plural = categories[category]?.plural ?? "organisations";
  const topic = "practical English training for your staff";
  const team = `while looking at ${plural} in ${country}, I came across ${name} and wanted to offer`;
  return {
    hello: `Hello ${name} team,`, alt: `Hi ${name} team,`, intro: team, team,
    follow: "I wanted to follow up about", focus: { "Team training": topic }, services: {}, cta: "",
    subject: name + ":",
    more: "We run level checks, team workshops and coaching for key roles, built around the calls, emails and meetings your staff handle in English.",
    call: "Ask which conversations in English matter most to their team.",
  };
}

export async function scheduleCompanies(d: DB) {
  const due = await one(d, `select 1 from sources s join source_configs f on f.source=s.id
    join source_credentials_metadata c on c.source=s.id
    where s.id='companies' and s.enabled and c.authorized and (f.retry_after is null or f.retry_after<now())
    and (f.last_poll is null or f.last_poll+make_interval(mins=>f.interval_min)<=now())
    and not exists(select 1 from worker_jobs w where w.source='companies' and w.state in ('ready','running'))
    and (select count(*) from company_prospects where status='prospect' and not synthetic
      and checked>=date_trunc('day',now(),'Asia/Karachi'))<$1`, [DAILY_PROSPECTS]);
  if (!due) return;
  await enqueue(d, "companies", {}, "companies:" + Math.floor(Date.now() / 60_000), 1, "companies");
  await d.query("update source_configs set last_poll=now() where source='companies'");
}

async function collect(d: DB, net: Net, synthetic: boolean) {
  const done = new Set((await rows(d, "select country||':'||category k from company_areas where collected>now()-interval '60 days'")).map(r => r.k));
  // Stable shuffle: consecutive collections land on different countries and sectors.
  const next = countries.flatMap(c => Object.keys(categories).map(k => [c, k]))
    .filter(([c, k]) => !done.has(c + ":" + k)).sort((a, b) => sha(a.join(":")).localeCompare(sha(b.join(":"))))[0];
  if (!next) return undefined;
  const elements = await net.overpass(overpassQuery(next[0], next[1])).catch(async e => {
    // A busy server says nothing about the area: try it again next batch.
    if (busy(e)) throw e;
    // Retry a failed or oversized area in seven days instead of blocking the rotation on it.
    await d.query(`insert into company_areas(country,category,collected) values($1,$2,now()-interval '53 days')
      on conflict(country,category) do update set collected=excluded.collected`, next);
    throw e;
  });
  const found = places(elements, next[0], next[1], synthetic);
  let added = 0;
  for (const p of found)
    added += (await d.query(`insert into company_prospects(domain,name,category,country,city,website,osm_ref,osm_email,osm_phone,synthetic)
      values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict(domain) do nothing`,
      [p.domain, p.name, p.category, p.country, p.city, p.website, p.osm_ref, p.osm_email?.slice(0, 254), p.osm_phone?.slice(0, 60), synthetic])).rowCount ?? 0;
  await d.query(`insert into company_areas(country,category,places) values($1,$2,$3)
    on conflict(country,category) do update set collected=now(),places=excluded.places`, [next[0], next[1], found.length]);
  return added;
}

// One batch: collect a new country and sector when the queue runs low, check
// up to 30 websites, then store each prospect once. Runs in the job transaction.
export async function companiesJob(d: DB, net: Net = live, synthetic = false, budget = 100_000) {
  const start = performance.now();
  if (synthetic) check((await one(d, "select current_database() as name")).name === "etc_test",
    "Use the isolated etc_test database for synthetic records");
  const queue = await one(d, "select count(*)::int n,count(distinct (country,category))::int areas from company_prospects where status='pending' and synthetic=$1", [synthetic]);
  let collected = 0, failure: string | undefined;
  // Many areas list no places. Keep collecting for up to 60 s until a full batch is
  // queued; the website budget below shrinks so the job stays inside the four-minute lease.
  for (let tries = 0; (queue.n + collected < 2 * BATCH || queue.areas < 3) && tries < 8; tries++) {
    if (tries && (queue.n + collected >= BATCH || performance.now() - start > 60_000)) break;
    const added = await collect(d, net, synthetic).catch(e => { failure = /^HTTP \d{3}$/.test(e.message) ? e.message : "Place collection failed"; return undefined; });
    if (added === undefined) break;
    collected += added;
  }
  budget = Math.max(0, Math.min(budget, 220_000 - (performance.now() - start)));
  // Round robin across areas, then lock. A parallel batch skips locked rows.
  const batch: Place[] = await rows(d, `select * from company_prospects where domain in (
      select domain from (select domain,row_number() over(partition by country,category order by created,domain) n
        from company_prospects where status='pending' and synthetic=$2) x order by n,md5(domain) limit $1)
    and status='pending' for update skip locked`, [BATCH, synthetic]);
  const signal = AbortSignal.timeout(budget);
  const results: Found[] = [];
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batch.length) }, async () => {
    while (next < batch.length) { const i = next++; results[i] = await enrich(batch[i], signal, net); }
  }));
  const run = await one(d, "insert into discovery_runs(source,results,synthetic,sample_count,fetched,dated,fresh,failure) values('companies',0,$1,$2,$3,$3,$3,$4) returning id",
    [synthetic, synthetic ? batch.length : 0, batch.length, batch.length ? null : failure ?? null]);
  const counts = { collected, checked: 0, emails: 0, prospects: 0, duplicates: 0, suppressed: 0 };
  await d.query("select pg_advisory_xact_lock(6125)");
  for (const [i, p] of batch.entries()) {
    const r = results[i];
    if (r.outcome === "skipped") continue;
    counts.checked++;
    if (r.email) counts.emails++;
    const outcome = r.email ? await store(d, p, r, run.id) : r.outcome;
    if (outcome === "prospect") counts.prospects++;
    if (outcome === "duplicate") counts.duplicates++;
    if (outcome === "suppressed") counts.suppressed++;
    await d.query("update company_prospects set status=$2,checked=now(),phone=$3 where domain=$1", [p.domain, outcome, r.phone ?? null]);
  }
  await d.query("update discovery_runs set results=$2,candidates=$3,qualified=$4,duplicates=$5,latency=$6 where id=$1",
    [run.id, counts.prospects, counts.emails, counts.prospects, counts.duplicates, Math.round(performance.now() - start)]);
  return counts;
}

async function store(d: DB, p: Place, r: Found, run: number) {
  const email = r.email!;
  if (await one(d, "select 1 where contact_suppressed($1) or contact_suppressed($2) or contact_suppressed($3)", [email, p.website, r.phone ?? ""]))
    return "suppressed";
  // An address already used by another company or any existing lead is not prospected again.
  if (await one(d, `select 1 from company_prospects where email=$1 and domain<>$2
      union all select 1 from contact_channels where lower(contact_ref)=$1 or (channel='Email' and lower(contact_ref) like '%@'||$3)`,
    [email, p.domain, p.domain.replace(/[%_\\]/g, "\\$&")]))
    return "duplicate";
  const country = countryName(p.country), label = categories[p.category].label;
  const body = `Company prospect: ${p.name}, ${label} in ${p.city ? p.city + ", " : ""}${country}. Website ${p.website}. ` +
    `Business email published at ${r.page}. Place data © OpenStreetMap contributors (ODbL).`;
  const cluster = await one(d, "insert into duplicate_clusters(digest,normalized) values($1,$2) on conflict(digest) do nothing returning id",
    [sha((p.synthetic ? "synthetic:" : "") + "company:" + p.domain), norm(body)]);
  if (!cluster) return "duplicate";
  const isRole = pickEmail([email], [p.domain])?.role;
  const breakdown = { "Target sector": 25, "Non-English-first market": 20, "Published business email": 15, "Role address": isRole ? 10 : 0 };
  const score = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const lead = (await one(d, `insert into opportunities(cluster,source,lang,country,geo_evidence,service,qualified,stage,synthetic)
      values($1,'companies','en',$2,$3,'corporate',true,'Qualified',$4) returning id`,
    [cluster.id, country, "OpenStreetMap place in " + country, !!p.synthetic])).id;
  await d.query("insert into classifications values($1,'Demand',$2,'Team training',$3,$4)",
    [lead, score / 100, ["Company prospect", label, isRole ? "Role address" : "Business address"], label]);
  await d.query("insert into lead_scores values($1,$2,$3)", [lead, score, breakdown]);
  const event = await one(d, `insert into raw_events(run,source,external_id,url,body,digest,published,opportunity)
      values($1,'companies',$2,$3,$4,$5,now(),$6) returning id`,
    [run, p.osm_ref ? "osm:" + p.osm_ref : null, canonical(p.website), body, sha(body), lead]);
  await d.query("insert into opportunity_evidence values($1,'Original evidence',false)", [event.id]);
  const channel = await one(d, "insert into contact_channels(opportunity,channel,contact_ref) values($1,'Email',$2) returning id", [lead, email]);
  await d.query("insert into contact_permissions(channel_id,status,evidence) values($1,'Granted',$2)",
    [channel.id, "Business address published by the company at " + r.page + " (B2B outreach authorised by owner 19 Dec 2026)"]);
  // A published phone is kept for reference only. It has no contact permission.
  if (r.phone) await d.query("insert into contact_channels(opportunity,channel,contact_ref) values($1,'Phone',$2)", [lead, r.phone]);
  await d.query("update company_prospects set email=$2,evidence_url=$3,opportunity=$4 where domain=$1", [p.domain, email, r.page, lead]);
  await enqueue(d, "writing", { lead, channelId: channel.id, kind: "Medium" }, "auto:" + channel.id, 2);
  await d.query("select pg_notify('leads',$1)", [String(lead)]);
  return "prospect";
}
