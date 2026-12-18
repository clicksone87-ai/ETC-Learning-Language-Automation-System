import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { adapter, fresh } from "../src/adapters.ts";
import { migrate, one, pool } from "../src/db.ts";
import { app } from "../src/server.ts";

// SYNTHETIC payloads only. Inject every upstream reply and never start a worker.
const query = { phrase: "SYNTHETIC English & classes", lang: "en" };
const text = "SYNTHETIC. I need English lessons for a work presentation.";
const now = Math.floor(Date.now() / 1000) * 1000;
const hoursAgo = (hours: number) => new Date(now - hours * 3_600_000).toISOString();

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
        { id: "stale", text, timestamp: hoursAgo(25) },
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
  assert.deepEqual(items.map((x) => x.published), [hoursAgo(23), hoursAgo(25), undefined]);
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
      const entries = [167, 169, null].map((age, i) => {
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
    assert.deepEqual(items.map((x) => x.published), [hoursAgo(167), hoursAgo(169), undefined]);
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
      { update_id: 32, message: { chat, date: seconds - 90000, text } },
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
  assert.deepEqual(first.items.map((x) => x.published), [hoursAgo(1), hoursAgo(25)]);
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
