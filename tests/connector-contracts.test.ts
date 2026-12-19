import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { ProviderHttpError } from "../src/http.ts";
import { adapter, fresh, socialQuery } from "../src/adapters.ts";
import { extract } from "../src/contacts.ts";
import { migrate, one, pool } from "../src/db.ts";
import { app } from "../src/server.ts";

// SYNTHETIC payloads only. Inject every upstream reply and never start a worker.
const query = { phrase: "SYNTHETIC English & classes", lang: "en" };
const text = "SYNTHETIC. I need English lessons for a work presentation.";
const now = Math.floor(Date.now() / 1000) * 1000;
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

test("SYNTHETIC web results retain the original social source's age limit", () => {
  for (const id of ["search", "duckduckgo", "google", "exa", "jina", "csv", "manual", "rss"]) {
    for (const host of ["m.facebook.com", "REDDIT.COM", "www.threads.net", "bsky.app", "x.com", "mastodon.social"]) {
      const post = { text, synthetic: true, url: "https://" + host + "/post/123" };
      assert.equal(fresh(id, post, now), ["search", "duckduckgo", "google"].includes(id)); // past-week searches
      assert.equal(fresh(id, { ...post, published: hoursAgo(168) }, now), true);
      assert.equal(fresh(id, { ...post, published: hoursAgo(168.01) }, now), false);
    }
    assert.equal(fresh(id, { text, synthetic: true, url: "https://youtu.be/123", published: hoursAgo(1) }, now), false);
    assert.equal(fresh(id, { text, synthetic: true, url: "https://notx.com/123", published: hoursAgo(165) }, now), true);
  }
});

test("SYNTHETIC web adapters retain dated evidence, reject bad dates and never reset old posts", () => {
  for (const source of ["serpapi","searchapi","firecrawl"]) {
    const row = {title:text, url:"https://example.org/", link:"https://example.org/"};
    const results = [
      {...row,published_at:hoursAgo(337)}, {...row,publishedDate:hoursAgo(335)},
      {...row,metadata:{datePublished:hoursAgo(338)}}, {...row,publishedDate:hoursAgo(-1)},
      {...row,published_at:"2026-02-31T00:00:00Z"},
    ];
    const items = adapter(source).normalize({organic_results:results,data:{web:results}});
    assert.deepEqual(items.map(i=>fresh(source,i,now)),[false,true,false],source);
  }
});

test("SYNTHETIC ranked web results survive a familiar first URL, deduplicate and use publication fields", async () => {
  process.env.SEARX_URL = "https://searx.example.org/search";
  process.env.CONFIRMED_FREE_SOURCES = "";
  const first = "https://example.org/repeat";
  const results = [
    { title: text, url: first },
    { title: "SYNTHETIC", content: "Busco clases de ingl&#233;s. learner&#64;fixture.invalid", url: "https://example.org/new", publishedDate: now / 1000 },
    { title: text, url: "https://example.org/new?utm_medium=fixture", publishedDate: hoursAgo(1) },
    { title: text, url: "https://example.org/other", published_at: String(now - 3600000) },
    { title: text, url: "https://example.org/invalid", publishedDate: "2026-02-31T00:00:00Z" },
    { title: text, url: "https://example.org/future", publishedDate: hoursAgo(-3) },
  ];
  const source = adapter("search", async (url) => {
    assert.equal(url.searchParams.get("q"), socialQuery(query.phrase)); // social posts, like the event-leads system
    assert.equal(url.searchParams.get("time_range"), "week");
    return JSON.stringify({ results });
  });
  const page = await source.discover({ ...query, checkpoint: first });
  assert.deepEqual(page.items.map(i => i.published), [hoursAgo(0), hoursAgo(1)]);
  assert.equal(page.items[0].text, "SYNTHETIC Busco clases de inglés. learner@fixture.invalid");
  assert.ok(page.checkpoint && !page.checkpoint.includes("example.org"));
  results.reverse();
  assert.deepEqual((await source.discover({ ...query, checkpoint: page.checkpoint })).items, []);
  results.push({ title: text, url: "https://example.org/latest" });
  const next = await source.discover({ ...query, checkpoint: page.checkpoint });
  assert.deepEqual(next.items.map(i => i.url), ["https://example.org/latest"]);
});

test("SYNTHETIC DuckDuckGo keeps new lower-ranked results and propagates throttling", async t => {
  process.env.SCRAPERS_URL = "http://synthetic.invalid";
  const items = ["first", "new"].map(id => ({ text, synthetic: true, url: "https://example.org/" + id }));
  const replies = [Response.json({ items }), Response.json({ items }), new Response(null, { status: 429, headers:{"Retry-After":"172800"} })];
  const calls = t.mock.method(globalThis, "fetch", async () => replies.shift()!);
  const source = adapter("duckduckgo");
  const page = await source.discover({ ...query, checkpoint: items[0].url });
  assert.deepEqual(page.items.map(i => i.url), [items[1].url]);
  assert.deepEqual((await source.discover({ ...query, checkpoint: page.checkpoint })).items, []);
  await assert.rejects(source.discover(query), (error: unknown) =>
    error instanceof ProviderHttpError && error.message === "HTTP 429" && !!error.retryAt &&
    error.retryAt.getTime() > Date.now() + 171000000);
  assert.equal(calls.mock.callCount(), 3);
});

test("SYNTHETIC Bluesky mixed-language requests survive missing profiles and late indexing", async () => {
  delete process.env.BLUESKY_APP_PASSWORD;
  delete process.env.BLUESKY_HANDLE;
  const uri = "at://did:plc:synthetic/app.bsky.feed.post/";
  const posts: any[] = [
    { uri: uri + "one", author: { did: "did:plc:synthetic", handle: "synthetic.invalid" }, record: { text, createdAt: hoursAgo(2) } },
    { uri: uri + "missing", record: { text }, indexedAt: hoursAgo(1) },
    { uri: uri + "bad" },
  ];
  const source = adapter("bluesky", async url => {
    assert.equal(url.hostname, "api.bsky.app");
    assert.equal(url.searchParams.has("lang"), false);
    assert.equal(url.searchParams.get("sort"), "latest");
    assert.ok(url.searchParams.get("since"));
    return JSON.stringify({ posts });
  });
  const page = await source.discover(query);
  assert.deepEqual(page.items.map(i => fresh("bluesky", i, now)), [true, false]);
  assert.equal(page.items[1].authorUrl, undefined);
  posts.push({ uri: uri + "late", record: { text: "SYNTHETIC Busco clases de inglés para el trabajo.", createdAt: hoursAgo(5) } });
  const late = await source.discover({ ...query, checkpoint: page.checkpoint });
  assert.deepEqual(late.items.map(i => i.externalId), [uri + "late"]);
  assert.equal(late.items[0].authorUrl, undefined);
  assert.ok(late.items[0].url?.endsWith("/post/late"));
});

test("SYNTHETIC Mastodon uses the public author's original content and UTC creation time", () => {
  const s = {
    visibility: "public", uri: "https://mastodon.social/@synthetic/1", created_at: "2024-01-01T05:00:00+05:00",
    content: "<p>" + text + " Email learner&#x40;fixture.invalid. WhatsApp &#43;1 202 555 0145.</p>",
    account: { note: "hidden@fixture.invalid", url: "https://mastodon.social/@synthetic" },
  };
  const posts = adapter("mastodon").normalize([
    { ...s, reblog: s }, { ...s, visibility: "private" }, { ...s, account: { bot: true } }, s,
  ]);
  assert.equal(posts.length, 1);
  assert.equal(posts[0].published, "2024-01-01T00:00:00.000Z");
  assert.equal(posts[0].url, s.uri);
  assert.deepEqual(extract(posts[0].text).map(c => c.ref).sort(), ["+12025550145", "learner@fixture.invalid"]);
});

test("SYNTHETIC Lemmy preserves each public reply independently from its thread and creator", async () => {
  const post = { ap_id: "https://lemmy.world/post/1", name: "SYNTHETIC thread owner@fixture.invalid", published: hoursAgo(169) };
  const comment = { ap_id: "https://lemmy.world/comment/2", content: text, published: hoursAgo(2) };
  const source = adapter("lemmy", async url => {
    assert.equal(url.searchParams.get("type_"), "All");
    return JSON.stringify({
      posts: [{ post, creator: { name: "SYNTHETIC author" } }],
      comments: [
        { post, comment, creator: { name: "SYNTHETIC learner" } },
        { post, comment: { ...comment, ap_id: "https://lemmy.world/comment/3", removed: true } },
        { post, comment: { ...comment, ap_id: "https://lemmy.world/comment/4", published: undefined } },
      ],
    });
  });
  const { items } = await source.discover(query);
  assert.equal(items.length, 3);
  const current = items.filter(i => fresh("lemmy", i, now));
  assert.deepEqual(current.map(i => [i.text, i.url, i.author]), [[text, comment.ap_id, "SYNTHETIC learner"]]);
});

test("SYNTHETIC Threads token gate, recent search, publication time and replay", async () => {
  delete process.env.THREADS_TOKEN;
  let calls = 0;
  const source = adapter("threads", async (url, headers = {}) => {
    calls++;
    assert.equal(url.origin + url.pathname, "https://graph.threads.net/v1.0/keyword_search");
    assert.equal(url.searchParams.get("q"), query.phrase);
    assert.equal(url.searchParams.get("search_type"), "RECENT");
    assert.ok(url.searchParams.get("fields")?.split(",").includes("timestamp"));
    assert.equal(url.searchParams.has("access_token"), false);
    assert.equal(headers.Authorization, "Bearer SYNTHETIC");
    return JSON.stringify({
      data: [
        { id: "recent", text, timestamp: hoursAgo(23), permalink: "https://example.org/recent" },
        { id: "stale", text, timestamp: hoursAgo(169) },
        { id: "undated", text },
      ],
    });
  });
  await assert.rejects(source.discover(query), /configuration missing/);
  assert.equal(calls, 0);
  process.env.THREADS_TOKEN = "SYNTHETIC";
  const { items, checkpoint } = await source.discover(query);
  assert.equal(checkpoint, "recent");
  assert.equal(items[0].url, "https://example.org/recent");
  assert.deepEqual(items.map((x) => x.published), [hoursAgo(23), hoursAgo(169), undefined]);
  assert.deepEqual(items.map((x) => fresh("threads", x, now)), [true, false, false]);
  assert.deepEqual((await source.discover({ ...query, checkpoint })).items, []);
  assert.equal(calls, 2);
});

for (const source of ["forum", "tutor"]) {
  test("SYNTHETIC " + source + " approved feed, link, date limit and checkpoint", async () => {
    const base = "https://feeds.example.org/" + source;
    process.env[source.toUpperCase() + "_URL"] = base;
    process.env.ALLOWED_FEED_HOSTS = "other.example.org";
    let calls = 0;
    const feed = adapter(source, async (url) => {
      calls++;
      assert.equal(url.href, base);
      const entries = [335, 337, null].map((age, i) => {
        const id = source + "-" + i;
        const link = "https://example.org/" + id;
        const date = age === null ? "" : hoursAgo(age);
        return source === "forum"
          ? "<item><guid>" + id + "</guid><title>" + text + "</title><link>" + link +
            "</link>" + (date ? "<pubDate>" + date + "</pubDate>" : "") + "</item>"
          : '<entry><id>' + id + '</id><title>' + text + '</title><link href="' + link +
            '"/>' + (date ? "<published>" + date + "</published>" : "") + "</entry>";
      }).join("");
      return source === "forum"
        ? "<rss><channel>" + entries + "</channel></rss>"
        : "<feed>" + entries + "</feed>";
    });
    await assert.rejects(feed.discover(query), /Host not approved/);
    assert.equal(calls, 0);
    process.env.ALLOWED_FEED_HOSTS = "other.example.org,feeds.example.org";
    const { items, checkpoint } = await feed.discover(query);
    assert.equal(checkpoint, source + "-0");
    assert.equal(items[0].url, "https://example.org/" + checkpoint);
    assert.deepEqual(items.map((x) => x.published), [hoursAgo(335), hoursAgo(337), undefined]);
    assert.deepEqual(items.map((x) => fresh(source, x, now)), [true, false, false]);
    assert.deepEqual((await feed.discover({ ...query, checkpoint })).items, []);
    assert.equal(calls, 2);
  });
}

test("SYNTHETIC Telegram isolates the allowed chat and advances past non-text updates", async () => {
  process.env.TELEGRAM_BOT_TOKEN = "12345:SYNTHETIC";
  delete process.env.TELEGRAM_CHAT_ID;
  const offsets: string[] = [];
  const seconds = now / 1000;
  const chat = { id: -42 };
  const bot = adapter("telegram", async (url) => {
    assert.equal(url.origin + url.pathname, "https://api.telegram.org/bot12345:SYNTHETIC/getUpdates");
    assert.equal(url.searchParams.get("limit"), "25");
    const offset = url.searchParams.get("offset")!;
    offsets.push(offset);
    const result = offset === "0" ? [
      { update_id: 31, message: { chat, date: seconds - 3600, text } },
      { update_id: 32, message: { chat, date: seconds - 169 * 3600, text } },
      { update_id: 33, message: { chat, text } },
      { update_id: 34, message: { chat: { id: -43 }, date: seconds, text } },
    ] : offset === "35" ? [
      { update_id: 35, message: { chat, date: seconds, photo: [] } },
    ] : offset === "36" ? [
      { update_id: 36, message: { chat, date: seconds, text } },
    ] : [];
    return JSON.stringify({ ok: true, result });
  });
  await assert.rejects(bot.discover(query), /configuration missing/);
  assert.equal(offsets.length, 0);
  process.env.TELEGRAM_CHAT_ID = String(chat.id);
  const first = await bot.discover(query);
  assert.deepEqual(first.items.map((x) => x.externalId), ["31", "32"]);
  assert.deepEqual(first.items.map((x) => x.published), [hoursAgo(1), hoursAgo(169)]);
  assert.deepEqual(first.items.map((x) => fresh("telegram", x, now)), [true, false]);
  assert.equal(first.checkpoint, "35");
  const media = await bot.discover({ ...query, checkpoint: first.checkpoint });
  assert.deepEqual(media, { items: [], checkpoint: "36" });
  const resumed = await bot.discover({ ...query, checkpoint: media.checkpoint });
  assert.deepEqual(resumed.items.map((x) => x.externalId), ["36"]);
  assert.equal(resumed.checkpoint, "37");
  const replay = await bot.discover({ ...query, checkpoint: resumed.checkpoint });
  assert.deepEqual(replay, { items: [], checkpoint: "37" });
  assert.deepEqual(offsets, ["0", "35", "36", "37"]);
});

test("SYNTHETIC inbound HTTP rejects unauthorized input and deduplicates approved retries", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  process.env.DISCOVERY_ENABLED = "false";
  process.env.CONFIRMED_FREE_SOURCES = "";
  process.env.CONFIRMED_FREE_PROVIDERS = "";
  const token = "SYNTHETIC-" + randomUUID();
  process.env.INBOUND_TOKEN = token;
  await migrate();
  const server = app().listen(0, "127.0.0.1");
  t.after(async () => {
    process.env.DISCOVERY_ENABLED = "false";
    server.close();
    await pool.end();
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const url = "http://127.0.0.1:" + address.port + "/api/inbound";
  const externalId = randomUUID();
  const post = (credential: string) => fetch(url, {
    method: "POST",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "X-ETC": "1",
      Authorization: "Bearer " + credential,
    },
    body: JSON.stringify({ text: text + " " + externalId, synthetic: true, externalId }),
  });
  const counts = () => one(pool, `select count(*)::int events,
      count(distinct r.opportunity)::int leads, count(*) filter(where o.synthetic)::int synthetic
    from raw_events r join opportunities o on o.id=r.opportunity
    where r.source='inbound' and r.external_id=$1`, [externalId]);
  assert.equal((await post(token)).status, 403);
  // Only the loopback request handler observes this switch. No scheduler runs.
  process.env.DISCOVERY_ENABLED = "true";
  assert.equal((await post("SYNTHETIC-invalid")).status, 403);
  assert.deepEqual(await counts(), { events: 0, leads: 0, synthetic: 0 });
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await post(token);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { accepted: true });
  }
  assert.deepEqual(await counts(), { events: 2, leads: 1, synthetic: 2 });
});
