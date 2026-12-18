// Isolated reference service. No lead database, source credentials or outreach access.
import { readFile, writeFile, rename } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { referenceSearch, referenceSources, type Reference } from "./references.ts";
import { checkResponse, ProviderHttpError } from "./http.ts";
import { feedItems } from "./adapters.ts";

const labels = { gdelt:"GDELT", wikipedia:"Wikipedia", archive:"Internet Archive",
  commoncrawl:"Common Crawl", bbc:"RSSHub · BBC Learning English" };
type Source = keyof typeof labels;
type Entry = { next:number; fetched?:number; status:string; links:Reference[] };
type Catalogue = Partial<Record<Source, Entry>>;
const hour = 3600000;
const sources: Source[] = [...referenceSources, "bbc"];
const topics = ["IELTS", "TOEFL", "Cambridge English", "TOEIC", "English language learning"];
const locales = ["en","es","pt","it","ar","fr","de","ja"];

export async function learningFeed(request = fetch): Promise<Reference[]> {
  // A fixed official education route. No user-supplied paths or arbitrary feed proxy.
  const response = await request("http://rsshub:1200/bbc/learningenglish/english-at-work?limit=5", {signal:AbortSignal.timeout(20_000), redirect:"error"});
  checkResponse(response);
  const xml = await response.text();
  if (xml.length > 1_500_000) throw Error("Large feed");
  return feedItems(xml, { titleOnly:true }).flatMap(item => {
    try {
      const u = new URL(item.url);
      if (u.protocol !== "https:" || u.username || u.password || u.port || u.hostname !== "www.bbc.co.uk" || !u.pathname.startsWith("/learningenglish/")) return [];
      const title = item.text.trim().slice(0,140);
      if (!title || /[<>@]/.test(title)) return [];
      return [{title,url:u.origin + u.pathname}];
    } catch { return []; }
  }).slice(0,5);
}

export async function refresh(source:Source, previous:Entry|undefined, now:number, lookup = referenceSearch, rss = learningFeed):Promise<Entry> {
  if (previous && previous.next > now) return previous;
  const day = Math.floor(now/(24*hour));
  const phrase = topics[day % topics.length];
  const lang = source === "wikipedia" ? locales[day % locales.length] : "en";
  try {
    const links = source === "bbc" ? await rss() : await lookup(source, {phrase,lang});
    return {links, fetched:now, status:links.length ? "Updated" : "No matching references", next:now+24*hour};
  } catch (error) {
    const http = error instanceof ProviderHttpError ? error : undefined;
    const pause = http && [401,402,403,407,429,451].includes(http.status) ? 24 : 6;
    return {links:previous?.links ?? [], fetched:previous?.fetched, status:http?.message ?? "Unavailable",
      next: Math.max(now+pause*hour,http?.retryAt?.getTime() ?? 0)};
  }
}

const html = (s:string) => s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const stamp = (n:number) => new Date(n).toISOString().slice(0,16).replace("T"," ")+" UTC";
// Static, user-opened directories. Keep them outside the fetch queue and stored snapshots.
const boardGroups = [
  ["United Kingdom", [
    ["FindTutors", "Student requests · English as a foreign language", "https://www.findtutors.co.uk/efl-students/"],
    ["Gumtree", "English classifieds · Save a search alert", "https://www.gumtree.com/business-services/tuition-lessons/language-services/english-classes"],
    ["Superprof", "Tutor profile · Receive lesson requests", "https://www.superprof.co.uk/tutor/"],
  ]],
  ["Spain & France", [
    ["Tusclasesparticulares", "Spain · Students seeking English lessons", "https://www.tusclasesparticulares.com/alumnos/ingles.aspx"],
    ["VosCours", "France · Students seeking English lessons", "https://www.voscours.fr/eleves/anglais"],
  ]],
  ["Saudi Arabia", [
    ["Expat.com", "Language classifieds · Create an email alert", "https://www.expat.com/en/classifieds/middle-east/saudi-arabia/language-classes.html"],
  ]],
  ["Worldwide", [
    ["Apprentus", "Tutor profile · Receive student enquiries", "https://www.apprentus.com/en/how-to-become-a-tutor-teacher"],
  ]],
] as const;

const boards = `<nav aria-labelledby="boards">
<h2 id="boards">Tutoring boards</h2>
<p>Open a board to review requests or sign up for alerts. Check the post date and reply through the platform. ETC does not import these listings.</p>
<div class="regions">${boardGroups.map(([region, links]) =>
    `<div><h3>${html(region)}</h3><ul>${links.map(([name, purpose, url]) =>
      `<li><a rel="noopener noreferrer" href="${html(url)}">${html(name)}<small>${html(purpose)}</small></a></li>`
    ).join("")}</ul></div>`
  ).join("")}</div></nav>`;

export function render(data:Catalogue) {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>ETC · English learning resources</title>
<style>body{background:#070c18;color:#eef4ff;font:16px/1.5 system-ui;max-width:910px;margin:4rem auto;padding:0 1.2rem}
header,small,p{color:#a6b9d2}header{letter-spacing:.13em;font-weight:700;font-size:13px}h1{letter-spacing:-.04em;line-height:1.15}
section,nav{margin:1rem 0;padding:1.25rem;background:#101a2e;border:1px solid #283955;border-radius:15px}
h2{margin:0;font-size:1.22rem}a{color:#84d5ff;overflow-wrap:anywhere}a:hover{color:white}li{margin:.4rem 0}
nav p{margin:.4rem 0 1rem;font-size:.93rem}
.regions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr));gap:1rem 2rem}
h3{margin:0;padding-top:.7rem;border-top:1px solid #283955;font-size:.92rem}
nav ul{list-style:none;padding:0;margin:.3rem 0 0}nav li{margin:0}
nav a{display:block;padding:.35rem 0;text-decoration:none;font-weight:600}
nav small{display:block;font-weight:400}nav a:hover{text-decoration:underline}
a:focus-visible{outline:2px solid #84d5ff;outline-offset:3px}</style>
<header>ETC &nbsp; / &nbsp; RESEARCH LIBRARY</header><h1>English learning resources</h1>
<p>Tutoring boards, exam announcements and reading material. Only original requests enter learner review.</p>
${boards}
${sources.map(id => {
    const record = data[id];
    const items = record?.links.filter(r => /^https:\/\//.test(r.url)).map(r =>
      `<li><a rel="noopener noreferrer" href="${html(r.url)}">${html(r.title)}</a></li>`).join("");
    return `<section><h2>${labels[id]}</h2><small>${record ? html(record.status) +
      (record.fetched ? " · Last checked " + stamp(record.fetched) : "") + " · Next check " + stamp(record.next) : "Awaiting first check"}</small>${items ? "<ul>"+items+"</ul>" : ""}</section>`;
  }).join("")}</html>`;
}

async function save(file:string, body:string) {
  await writeFile("/data/"+file+".tmp",body);
  await rename("/data/"+file+".tmp","/data/"+file);
}
async function run() {
  const data:Catalogue = await readFile("/data/catalogue.json","utf8").then(JSON.parse, error => {
    if (error.code !== "ENOENT") throw error;
    return {};
  });
  // Older snapshots combined the headline with the escaped article description.
  if (data.bbc) {
    for (const row of data.bbc.links) row.title = row.title.split(/<|&lt;/i, 1)[0].trim();
    data.bbc.links = data.bbc.links.filter(row => row.title);
  }
  await save("catalogue.json",JSON.stringify(data));
  await save("index.html",render(data));
  for (;;) {
    for (const source of sources) {
      if ((data[source]?.next ?? 0) > Date.now()) continue;
      // Reserve before dispatch to avoid a rapid retry loop after an interrupted process.
      const previous = data[source];
      data[source] = { ...previous, status:"Checking", links:previous?.links ?? [], next:Date.now()+hour };
      await save("catalogue.json",JSON.stringify(data));
      data[source] = await refresh(source,previous,Date.now());
      await save("catalogue.json",JSON.stringify(data));
      await save("index.html",render(data));
    }
    await delay(5*60_000);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await run();
