import assert from "node:assert/strict";
import { test } from "node:test";
import { adapter, fresh, groupPost, missing, socialQuery, webQuery } from "../src/adapters.ts";
import { extract } from "../src/contacts.ts";
import { ageLimit } from "../src/freshness.ts";
import { canonical, library } from "../src/intent.ts";
import { learnerQueries } from "../src/searches.ts";
import { searchTopics } from "../src/topics.ts";

// SYNTHETIC payloads only. Every upstream reply is injected and nothing reaches the network.
const query = { phrase: "SYNTHETIC English tutor for my son", lang: "en" };
const now = Date.now();
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000);
const seconds = (hours: number) => Math.floor(+hoursAgo(hours) / 1000);

test("SYNTHETIC past-week searches distinguish missing labels from old, impossible or future dates", () => {
  for (const engine of ["google", "serpapi"]) {
    const rows = [undefined, "2 days ago", "2020-01-02", "Feb 31, 2026", "Dec 25, 2099", "unknown"].map((date, i) =>
      ({ title: "SYNTHETIC English class", link: "https://example.org/post/" + i, date }));
    const items = adapter(engine).normalize(engine === "google" ? { results: rows } : { organic_results: rows });
    assert.deepEqual(items.map(i => fresh(engine, i, Date.now())), [true, true, false], engine);
    assert.equal(items[2].published, "2020-01-02T00:00:00.000Z");
  }
});

test("SYNTHETIC a Serper page dated only in another language returns nothing instead of failing", () => {
  const rows = ["2 ditë më parë", "3 дні тому"].map((date, i) => ({ title: "SYNTHETIC English class", link: "https://example.org/post/" + i, date }));
  assert.deepEqual(adapter("google").normalize({ organic: rows }), []);
  assert.throws(() => adapter("google").normalize({ organic: [{ title: "SYNTHETIC English class", link: "notaurl" }] }), /Invalid source format/);
});

test("SYNTHETIC new sources need no keys and keep their freshness classes", () => {
  for (const id of ["stackexchange", "wordreference", "tenders"]) assert.deepEqual(missing(id), [], id);
  assert.equal(ageLimit("wordreference", "https://forum.wordreference.com/threads/synthetic.1/"), 7);
  assert.equal(ageLimit("tenders", "https://ted.europa.eu/en/notice/-/detail/1-2026"), 14);
});

test("SYNTHETIC Instagram comments convert seconds, milliseconds and offsets, rejecting impossible dates", () => {
  const at = seconds(2);
  const data = [at, at * 1000, new Date((at + 3 * 3600) * 1000).toISOString().replace("Z", "+0300"),
    "2024-02-31T03:00:00+0300", seconds(-1), undefined].map((timestamp, n) =>
    ({ id: String(n), timestamp, text: "SYNTHETIC Instagram comment" }));
  const items = adapter("instagram").normalize({ data });
  const utc = new Date(at * 1000).toISOString();
  assert.deepEqual(items.map(i => i.published), [utc, utc, utc, undefined]);
  assert.deepEqual(items.map(i => fresh("instagram", i, now)), [true, true, true, false]);
});

test("SYNTHETIC Stack Exchange lists new ELL questions without a phrase and dates them from Unix seconds", async () => {
  const base = { title: "SYNTHETIC Which tense is correct?", body: "<p>I am studying English &amp; need help.</p>" };
  const question = (id: number, creation_date: unknown, owner?: object) =>
    ({ ...base, question_id: id, link: "https://ell.stackexchange.com/questions/" + id + "/synthetic", creation_date, owner });
  const items = [
    question(3, seconds(2), { display_name: "SYNTHETIC learner", link: "https://ell.stackexchange.com/users/9/synthetic" }),
    question(2, seconds(169), { display_name: "SYNTHETIC deleted", user_type: "does_not_exist" }),
    question(1, "soon"),
    question(4, seconds(-1)),
    question(0, seconds(1)), null,
    question(-1, seconds(1)),
  ];
  const asked: URL[] = [];
  const source = adapter("stackexchange", async url => {
    asked.push(url);
    return JSON.stringify({ items, has_more: false, quota_remaining: 290 });
  });
  const first = await source.discover(query);
  assert.equal(asked[0].origin + asked[0].pathname, "https://api.stackexchange.com/2.3/questions");
  assert.equal(asked[0].searchParams.has("q"), false);
  assert.equal(asked[0].searchParams.get("site"), "ell");
  assert.equal(asked[0].searchParams.get("sort"), "creation");
  assert.ok(Math.abs(Number(asked[0].searchParams.get("fromdate")) - seconds(168)) <= 5);
  // A future question is dropped; a malformed time leaves that one question undated.
  assert.deepEqual(first.items.map(i => i.externalId), ["3", "2", "1"]);
  assert.deepEqual(first.items.map(i => i.published), [new Date(seconds(2) * 1000).toISOString(),
    new Date(seconds(169) * 1000).toISOString(), undefined]);
  assert.deepEqual(first.items.map(i => fresh("stackexchange", i, now)), [true, false, false]);
  assert.equal(first.items[0].text, "SYNTHETIC Which tense is correct? I am studying English & need help.");
  assert.equal(first.items[0].authorUrl, "https://ell.stackexchange.com/users/9/synthetic");
  assert.equal(first.items[1].authorUrl, undefined);
  assert.equal(first.items[2].authorUrl, undefined);
  assert.deepEqual((await source.discover({ ...query, checkpoint: first.checkpoint })).items, []);
  items.unshift(question(5, seconds(1)));
  const next = await source.discover({ ...query, checkpoint: first.checkpoint });
  assert.deepEqual(next.items.map(i => i.externalId), ["5"]);
});

test("SYNTHETIC ELL respects a successful response's backoff and exhausted quota", async () => {
  for (const [quota_remaining, backoff, seconds] of [[1, 90, 90], [0, 120, 86400]]) {
    const source = adapter("stackexchange", async () => JSON.stringify({ items: [], quota_remaining, backoff }));
    const earliest = Date.now() + seconds * 1000;
    const result = await source.discover(query);
    assert.ok(result.retryAt && +result.retryAt >= earliest && +result.retryAt <= Date.now() + seconds * 1000);
  }
});

test("SYNTHETIC WordReference dates a thread only before its first reply and drops quoted words", async () => {
  // RFC 822 with an explicit offset, the way the forum writes pubDate.
  const rfc = (at: Date, offsetHours = 0) => new Date(+at + offsetHours * 3_600_000).toUTCString()
    .replace("GMT", (offsetHours < 0 ? "-" : "+") + String(Math.abs(offsetHours)).padStart(2, "0") + "00");
  const thread = (id: number, replies: number, date: string, body: string) =>
    "<item><title>SYNTHETIC thread " + id + "</title><pubDate>" + date + "</pubDate>" +
    "<link>https://forum.wordreference.com/threads/synthetic." + id + "/</link>" +
    '<guid isPermaLink="false">urn:xenforo:thread:' + id + "</guid>" +
    "<author>invalid@example.com (SYNTHETIC" + id + ")</author><dc:creator>SYNTHETIC" + id + "</dc:creator>" +
    "<content:encoded><![CDATA[<div class=\"bbWrapper\">" + body + "</div>]]></content:encoded>" +
    "<slash:comments>" + replies + "</slash:comments></item>";
  const quote = '<blockquote data-quote="" class="bbCodeBlock"><div>SYNTHETIC said:</div>Outer <blockquote>inner</blockquote> tail</blockquote>';
  const at = new Date(Math.floor(+hoursAgo(3) / 1000) * 1000);
  const threads = [
    thread(105, 0, rfc(hoursAgo(2)), "I&#039;m learning English. " + quote + " Is this natural?"),
    thread(104, 3, rfc(hoursAgo(1)), "An old question with a new reply."),
    thread(103, 0, rfc(at, 5), "Posted from a +0500 zone."),
    thread(102, 0, rfc(hoursAgo(-2)), "Future date."),
    thread(109, 0, rfc(hoursAgo(1)), "Off-site thread").replace("forum.wordreference.com", "test.invalid"),
    thread(110, 0, rfc(hoursAgo(1)), "Mismatched ID").replace("synthetic.110", "synthetic.115"),
    thread(101, 0, rfc(hoursAgo(4)), "Question <blockquote>never closed"),
  ];
  const feed = () => '<?xml version="1.0" encoding="utf-8"?><rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"' +
    ' xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:slash="http://purl.org/rss/1.0/modules/slash/">' +
    "<channel><title>SYNTHETIC</title>" + threads.join("") + "</channel></rss>";
  const source = adapter("wordreference", async url => {
    assert.equal(url.href, "https://forum.wordreference.com/forums/english-only.6/index.rss");
    return feed();
  });
  const first = await source.discover(query);
  assert.deepEqual(first.items.map(i => i.externalId),
    ["urn:xenforo:thread:105", "urn:xenforo:thread:104", "urn:xenforo:thread:103", "urn:xenforo:thread:101"]);
  assert.deepEqual(first.items.map(i => i.published), [new Date(Math.floor(+hoursAgo(2) / 1000) * 1000).toISOString(),
    undefined, at.toISOString(), new Date(Math.floor(+hoursAgo(4) / 1000) * 1000).toISOString()]);
  assert.deepEqual(first.items.map(i => fresh("wordreference", i, now)), [true, false, true, true]);
  assert.equal(first.items[0].text, "SYNTHETIC thread 105 I'm learning English. Is this natural?");
  assert.equal(first.items[3].text, "SYNTHETIC thread 101 Question");
  assert.equal(first.items[0].author, "SYNTHETIC105");
  assert.ok(first.items.every(i => i.authorUrl === undefined && i.url?.startsWith("https://forum.wordreference.com/threads/")));
  // A reply moves an old thread to the top. Seen threads stay seen; a new thread still appears.
  threads.splice(1, 1);
  threads.unshift(thread(104, 4, rfc(hoursAgo(0)), "An old question with a new reply."));
  assert.deepEqual((await source.discover({ ...query, checkpoint: first.checkpoint })).items, []);
  threads.unshift(thread(106, 0, rfc(hoursAgo(0.5)), "I need an English tutor."));
  const next = await source.discover({ ...query, checkpoint: first.checkpoint });
  assert.deepEqual(next.items.map(i => i.externalId), ["urn:xenforo:thread:106"]);
});

test("SYNTHETIC TED tenders keep open notices with the buyer contact, country and UTC day", async t => {
  const day = (hours: number) => hoursAgo(hours).toISOString().slice(0, 10);
  const notice = (number: string, type: string, extra: object = {}) => ({
    deadline: [hoursAgo(-5).toISOString(), hoursAgo(-3).toISOString()],
    "publication-number": number, "notice-type": type, "publication-date": day(30) + "+01:00",
    "notice-title": { eng: "Czechia – Provision of language courses – SYNTHETIC Výuka anglického jazyka", ces: "SYNTHETIC" },
    "buyer-name": { ces: ["SYNTHETIC Ředitelství", "SYNTHETIC second buyer"] },
    "buyer-email": ["buyer@fixture.invalid", "buyer@fixture.invalid"], "buyer-country": ["CZE"],
    "description-proc": { ces: "SYNTHETIC kurzy angličtiny pro zaměstnance" }, ...extra,
  });
  const notices = [
    notice("900002-2026", "cn-standard"),
    notice("900003-2026", "can-standard"),
    notice("900004-2026", "cn-social", { "buyer-email": ["a@fixture.invalid", "b@fixture.invalid"], "buyer-country": ["XYZ"], "description-proc": undefined,
      "description-lot": { pol: ["SYNTHETIC lot one", "SYNTHETIC lot two"] }, "publication-date": day(35) + "Z" }),
    notice("900006-2026", "pin-only"),
    notice("900007-2026", "cn-standard", { deadline: undefined }),
    notice("900008-2026", "cn-standard", { deadline: [hoursAgo(1).toISOString(), hoursAgo(-2).toISOString()] }),
    notice("900009-2026", "cn-standard", { deadline: ["soon"] }),
    notice("900010-2026", "cn-standard", { "publication-date": day(400) + "Z" }),
    notice("900011-2026", "cn-standard", { "publication-date": day(-60) + "Z" }),
    notice("900005-2026", "cn-social", { "publication-date": "2026-02-31+01:00" }),
    notice("SYNTHETIC", "cn-standard"),
  ];
  const requests: any[] = [];
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    requests.push({ url, method: init.method, body: JSON.parse(String(init.body)) });
    return Response.json({ notices, totalNoticeCount: notices.length });
  });
  const source = adapter("tenders");
  const first = await source.discover(query);
  const since = hoursAgo(168).toISOString().slice(0, 10).replaceAll("-", "");
  assert.equal(requests[0].url, "https://api.ted.europa.eu/v3/notices/search");
  assert.equal(requests[0].method, "POST");
  assert.equal(requests[0].body.query,
    "classification-cpv IN (80580000) AND publication-date>=" + since + " SORT BY publication-number DESC");
  assert.ok(requests[0].body.fields.includes("buyer-email") && requests[0].body.limit === 50);
  assert.equal(requests[0].body.scope, "ACTIVE");
  assert.ok(requests[0].body.fields.includes("deadline"));
  // Awards, planning notices, expired or uncertain deadlines and bad publication dates cannot qualify.
  assert.deepEqual(first.items.map(i => i.externalId), ["900002-2026", "900004-2026"]);
  const [open, other] = first.items;
  assert.equal(open.replyUntil, hoursAgo(-3).toISOString());
  assert.equal(open.text, "Czechia – Provision of language courses – SYNTHETIC Výuka anglického jazyka. " +
    "SYNTHETIC Ředitelství. Contact: buyer@fixture.invalid. SYNTHETIC kurzy angličtiny pro zaměstnance");
  assert.deepEqual(extract(open.text).map(c => c.ref), ["buyer@fixture.invalid"]);
  assert.equal(open.url, "https://ted.europa.eu/en/notice/-/detail/900002-2026");
  assert.equal(open.published, new Date(day(30) + "T00:00:00+01:00").toISOString());
  assert.equal(open.author, "SYNTHETIC Ředitelství");
  assert.equal(open.country, "Czechia");
  assert.equal(open.buyerEmail, "buyer@fixture.invalid");
  assert.equal(other.buyerEmail, undefined);
  assert.match(open.geoEvidence!, /Czechia/);
  assert.equal(fresh("tenders", open, now), true);
  assert.equal(other.text.includes("Contact:"), false);
  assert.match(other.text, /SYNTHETIC lot one SYNTHETIC lot two$/);
  assert.equal(other.country, undefined);
  assert.equal(other.published, new Date(day(35) + "T00:00:00Z").toISOString());
  assert.equal(fresh("tenders", other, now), true);
  assert.deepEqual((await source.discover({ ...query, checkpoint: first.checkpoint })).items, []);
});

test("SYNTHETIC Facebook group searches take about half of each day's turns and alternate per phrase", () => {
  const start = Date.parse("2026-12-24T12:00:00Z"), day = 86_400_000;
  const phrases = learnerQueries.map(q => q.phrase);
  const groups = (route: string, phrase: string, at: number) => webQuery(route, phrase, at).includes("site:facebook.com/groups");
  for (const phrase of phrases.slice(0, 50))
    assert.notEqual(groups("search", phrase, start), groups("search", phrase, start + day), phrase);
  const share = phrases.filter(p => groups("serpapi", p, start)).length / phrases.length;
  assert.ok(share > 0.35 && share < 0.65, String(share));
  const phrase = phrases.find(p => groups("search", p, start))!;
  assert.match(webQuery("firecrawl", phrase, start), /^.+ site:facebook\.com\/groups -"we offer"/);
  // Serper's free plan rejects operators, so its Facebook turn uses plain words.
  assert.equal(webQuery("serper", phrase, start), phrase + " facebook group");
  for (const route of ["search", "serpapi", "searchapi", "firecrawl"])
    assert.equal(webQuery(route, phrase, start + day), socialQuery(phrase), route);
  for (const route of ["google", "duckduckgo", "serper"])
    assert.equal(webQuery(route, phrase, start + day), phrase, route);
});

test("SYNTHETIC Facebook query schedule overrides the fallback independently of phrase or day", () => {
  for (const route of ["google", "duckduckgo", "search", "serpapi", "searchapi", "firecrawl", "serper"]) {
    assert.match(webQuery(route, query.phrase, now, true), route === "serper" ? / facebook group$/ : /site:facebook\.com\/groups/);
    assert.doesNotMatch(webQuery(route, query.phrase, now, false), / facebook group|site:facebook\.com\/groups/);
  }
});

test("SYNTHETIC Facebook group post aliases keep distinct comments and leave invalid links untouched", () => {
  const url = "https://www.facebook.com/groups/123/posts/456/";
  assert.equal(groupPost("https://m.facebook.com/groups/123/?multi_permalinks=456&ref=abc"), url);
  assert.equal(groupPost(url + "?x=1&reply_comment_id=56&comment_id=23"), url + "?comment_id=23&reply_comment_id=56");
  assert.notEqual(groupPost(url + "?comment_id=12"), groupPost(url + "?comment_id=34"));
  for (const link of [url.replace("https:", "ftp:"), url.replace("www.", "x@www."),
    url.replace(".com/", ".com:444/"), url.replace(".com/", ".com.invalid/"), url.replace("/groups/", "/./groups/"),
    url + "?comment_id=5&comment_id=4", url + "?multi_permalinks=789", url.replace("www.facebook.com", "127.0.0.1")])
    assert.equal(groupPost(link), link);
});

test("SYNTHETIC SearXNG and DuckDuckGo send the day's form and keep the past-week filter", async t => {
  process.env.SEARX_URL = "https://searx.example.org/search";
  process.env.SCRAPERS_URL = "http://synthetic.invalid";
  const asked: (string | null)[] = [];
  await adapter("search", async url => {
    assert.equal(url.searchParams.get("time_range"), "week");
    asked.push(url.searchParams.get("q"));
    return JSON.stringify({ results: [] });
  }).discover(query);
  t.mock.method(globalThis, "fetch", async (url: URL) => {
    asked.push(new URL(url).searchParams.get("q"));
    return Response.json({ items: [] });
  });
  await adapter("duckduckgo").discover(query);
  assert.deepEqual(asked, [webQuery("search", query.phrase), webQuery("duckduckgo", query.phrase)]);
});

test("SYNTHETIC Facebook group posts from web results merge across mobile hosts and permalinks", async () => {
  process.env.SEARX_URL = "https://searx.example.org/search";
  const title = "SYNTHETIC Looking for an English tutor for my son";
  const results = [
    { title, url: "https://m.facebook.com/groups/123/permalink/456/?mibextid=SYNTHETIC" },
    { title: title + " again", url: "https://www.facebook.com/groups/123/posts/456/" },
    { title, url: "https://www.google.com/url?q=" +
      encodeURIComponent("https://mbasic.facebook.com/groups/learn.english/posts/789?__cft__[0]=SYNTHETIC") },
    { title, url: "https://www.facebook.com/synthetic/posts/321" },
  ];
  const { items } = await adapter("search", async () => JSON.stringify({ results })).discover(query);
  assert.deepEqual(items.map(i => canonical(i.url)), ["https://facebook.com/groups/123/posts/456",
    "https://facebook.com/groups/learn.english/posts/789", "https://facebook.com/synthetic/posts/321"]);
  // A past-week search stands in for the missing date. Exa has no such filter.
  assert.ok(items.every(i => i.published === undefined && fresh("search", i, now)));
  assert.equal(fresh("exa", items[0], now), false);
});

test("SYNTHETIC dashboard searches match the added learner and exam topics", () => {
  for (const [term, topic] of [["English for kids","Child lessons"], ["aulas para crianças","Child lessons"],
    ["empleados","Team training"], ["grammar","English questions"], ["IELTS","Exam preparation"],
    ["spoken English","General English"], ["lezioni di inglese","Lessons"]])
    assert.ok(searchTopics(term).includes(topic), term);
});

test("SYNTHETIC every search phrase uses a registered language, stays short and appears once", () => {
  const registered = new Set(library.map(([lang]) => lang));
  const keys = learnerQueries.map(q => q.lang + ":" + q.phrase);
  assert.equal(new Set(keys).size, keys.length);
  for (const { lang, phrase } of learnerQueries) assert.ok(registered.has(lang) && phrase.length <= 60, lang + ":" + phrase);
  for (const [lang, phrase] of [["es", "busco profesor de inglés para mi hijo"], ["en", "English training for our employees"],
    ["ur", "انگریزی ٹیوٹر چاہیے بچے کے لیے"], ["ja", "子供 英会話 探しています"]])
    assert.ok(learnerQueries.some(q => q.lang === lang && q.phrase === phrase), phrase);
});
