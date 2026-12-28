// SYNTHETIC fixtures in each actor's dataset shape. No request leaves the process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { actorHeadroom, actorInput, adapter, apifyPace, fresh, groupBatch, redditPage, redditSearches, redditSince, subreddits, usageCycle } from "../src/adapters.ts";
import { classify } from "../src/intent.ts";
import { migrate, one, pool } from "../src/db.ts";
import { actorCommitment } from "../src/usage.ts";

const NOW = Date.UTC(2026, 11, 19, 12);
const HOUR = 3_600_000, DAY = 24 * HOUR;
// X ids embed their creation time in ms: (id >> 22) + 1288834974657.
const snowflake = (ms: number) => ((BigInt(ms) - 1288834974657n) << 22n).toString();
const env = (values: Record<string, string>) => {
  const old = Object.fromEntries(Object.keys(values).map(k => [k, process.env[k]]));
  Object.assign(process.env, values);
  return () => { for (const [k, v] of Object.entries(old)) v === undefined ? delete process.env[k] : process.env[k] = v; };
};

test("SYNTHETIC X search rows: seconds, ms, ISO offsets, snowflake check, invalid, future, missing profile", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const at = NOW - 2 * HOUR, id = snowflake(at);
  const row = (over: object) => ({ id, text: "SYNTHETIC I need an English tutor for IELTS", authorUsername: "synthetic_user",
    authorName: "Synthetic User", createdUtc: Math.floor(at / 1000), ...over });
  const items = adapter("apifyxs").normalize([
    row({}),
    row({ id: snowflake(at + 1000), createdUtc: at + 1000 }),
    row({ id: snowflake(at + 2000), createdUtc: "2026-12-19T15:00:02+05:00" }), // = at + 2 s in UTC
    row({ id: snowflake(at + 3000), createdUtc: Math.floor((at - 2 * DAY) / 1000) }), // disagrees with its id
    row({ id: snowflake(at + 4000), createdUtc: undefined }),
    row({ id: snowflake(at + 5000), createdUtc: "not a date" }),
    row({ id: snowflake(at + 6000), createdUtc: Math.floor((NOW + DAY) / 1000) }),
    row({ id: snowflake(at + 7000), authorUsername: undefined, authorName: null }),
    row({ id: 123456789 }), // numeric id may have lost precision
    row({ id: "../../x" }),
  ]);
  assert.equal(items.length, 6);
  const [seconds, ms, offset, mismatch, missing, noProfile] = items;
  assert.equal(seconds.published, new Date(Math.floor(at / 1000) * 1000).toISOString());
  assert.equal(seconds.url, "https://x.com/synthetic_user/status/" + id);
  assert.equal(seconds.authorUrl, "https://x.com/synthetic_user");
  assert.equal(seconds.author, "Synthetic User");
  assert.equal(ms.published, new Date(at + 1000).toISOString());
  assert.equal(offset.published, new Date(at + 2000).toISOString(), "offset stored as UTC");
  assert.equal(mismatch.published, undefined, "unverifiable date stays undated");
  assert.equal(missing.published, undefined, "never replaced by retrieval time");
  assert.equal(noProfile.url, "https://x.com/i/web/status/" + snowflake(at + 7000));
  assert.equal(noProfile.authorUrl, undefined);
  assert.equal(noProfile.author, undefined);
  for (const item of items) assert.equal(fresh("apifyxs", item, NOW), !!item.published);
  assert.equal(fresh("apifyxs", { ...seconds, published: new Date(NOW - 8 * DAY).toISOString() }, NOW), false);
});

test("SYNTHETIC Instagram reels: only detailed rows carry a date, UTC storage, missing owner", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const reel = (over: object) => ({ shortCode: "SYNTH01", id: "3000000000000000001", caption: "SYNTHETIC need help with OET speaking",
    ownerUsername: "synthetic.learner", ownerFullName: "Synthetic Learner", timestamp: "2026-12-18T10:00:00.000Z",
    hasDetails: true, ...over });
  const items = adapter("apifyig").normalize([
    reel({}),
    reel({ shortCode: "SYNTH02", timestamp: "2026-12-18T15:00:00+05:00" }),
    reel({ shortCode: "SYNTH03", timestamp: String(Math.floor((NOW - DAY) / 1000)) }),
    reel({ shortCode: "SYNTH04", hasDetails: false }),
    reel({ shortCode: "SYNTH05", timestamp: null }),
    reel({ shortCode: "SYNTH06", ownerUsername: undefined, ownerFullName: "", id: undefined }),
    reel({ shortCode: "SYNTH07", timestamp: "2026-12-31T00:00:00Z" }), // future
    reel({ shortCode: "SYNTH08", timestamp: "2026-02-30T00:00:00Z" }), // impossible day
    reel({ shortCode: undefined }),
    reel({ shortCode: "SYNTH09", caption: "" }),
  ]);
  assert.deepEqual(items.map(i => i.url?.split("/")[4]), ["SYNTH01", "SYNTH02", "SYNTH03", "SYNTH04", "SYNTH05", "SYNTH06"]);
  assert.equal(items[0].published, "2026-12-18T10:00:00.000Z");
  assert.equal(items[0].authorUrl, "https://www.instagram.com/synthetic.learner/");
  assert.equal(items[0].externalId, "3000000000000000001");
  assert.equal(items[1].published, "2026-12-18T10:00:00.000Z");
  assert.equal(items[2].published, new Date(NOW - DAY).toISOString());
  assert.equal(items[3].published, undefined, "estimated upload time is not a verified date");
  assert.equal(items[4].published, undefined);
  assert.equal(items[5].authorUrl, undefined);
  assert.equal(items[5].author, undefined);
  assert.equal(items[5].externalId, "SYNTH06");
  assert.deepEqual(items.map(i => fresh("apifyig", i, NOW)), [true, true, true, false, false, true]);
});

test("SYNTHETIC Facebook and LinkedIn rows keep siblings when one date is bad", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const post = (over: object) => ({ postText: "SYNTHETIC looking for an English tutor", url: "https://www.facebook.com/synthetic/posts/1",
    postId: "1", timestamp: NOW - HOUR, author: { name: "Synthetic", profileUrl: "https://www.facebook.com/synthetic" }, ...over });
  const fb = adapter("apifyfb").normalize([post({}), post({ postId: "2", timestamp: "garbage" }),
    post({ postId: "3", timestamp: NOW + DAY }), post({ postId: "4", timestamp: Math.floor((NOW - HOUR) / 1000) }),
    post({ postId: "5", timestamp: undefined, author: undefined })]);
  assert.deepEqual(fb.map(i => [i.externalId, i.published]), [["1", new Date(NOW - HOUR).toISOString()],
    ["4", new Date(Math.floor((NOW - HOUR) / 1000) * 1000).toISOString()], ["5", undefined]]);
  assert.equal(fb[2].authorUrl, undefined);
  const li = adapter("apifyli").normalize([
    { content: "SYNTHETIC need English coaching for client calls", linkedinUrl: "https://www.linkedin.com/posts/s1", id: "s1",
      postedAt: { date: "2026-12-18T09:00:00+02:00" }, author: { name: "Synthetic", linkedinUrl: "https://www.linkedin.com/in/synthetic" } },
    { content: "SYNTHETIC need English coaching for meetings", linkedinUrl: "https://www.linkedin.com/posts/s2", id: "s2",
      postedAt: { timestamp: NOW - 2 * HOUR } },
    { content: "SYNTHETIC need English coaching", linkedinUrl: "https://www.linkedin.com/posts/s3", id: "s3" },
  ]);
  assert.deepEqual(li.map(i => i.published), ["2026-12-18T07:00:00.000Z", new Date(NOW - 2 * HOUR).toISOString(), undefined]);
  assert.deepEqual(li.map(i => fresh("apifyli", i, NOW)), [true, true, false]);
});

test("SYNTHETIC actor inputs filter to the social window server-side", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const q = { phrase: "IELTS tutor needed", lang: "en" };
  assert.deepEqual(actorInput("apifyxs", q), { query: "IELTS tutor needed -filter:retweets since:2026-12-12",
    queryType: "Latest", maxItems: 20 });
  assert.deepEqual(actorInput("apifyig", { phrase: "ieltsspeaking", lang: "en" }), { hashtags: ["ieltsspeaking"],
    resultsLimit: 20, maxItems: 20, includeDetails: true, onlyPostsNewerThan: "2026-12-12T12:00:00.000Z" });
  assert.deepEqual(actorInput("apifyfb", q), { query: q.phrase, resultsCount: 20, searchType: "latest" });
  assert.deepEqual(actorInput("apifyli", q), { searchQueries: [q.phrase], maxPosts: 20, postedLimit: "week", sortBy: "date" });
});

test("SYNTHETIC Reddit and Facebook group batches never reach an arbitrary URL", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  assert.deepEqual(subreddits("IELTS TOEFL, PTE ../x r/evil https://evil.example"), ["IELTS", "TOEFL", "PTE"]);
  const since = (ms: number) => new Date(ms).toISOString();
  assert.equal(redditSince(undefined), since(NOW - DAY));
  // Replay a day on upgrade. A legacy timestamp belonged to the fastest source.
  assert.equal(redditSince("t:" + since(NOW - 2 * HOUR)), since(NOW - DAY));
  assert.equal(redditSince("t:" + since(NOW - 2 * DAY)), since(NOW - 2 * DAY));
  // Stale, future and malformed checkpoints fall back to the last day.
  for (const bad of ["t:" + since(NOW - 30 * DAY), "t:" + since(NOW + HOUR), "t:garbage", "t3_abc",
    "rd1:" + (NOW + HOUR) + ":25:v2:"])
    assert.equal(redditSince(bad), since(NOW - DAY));
  assert.deepEqual(actorInput("apifyrd", { phrase: "EnglishLearning IELTS", lang: "en" }), {
    urls: ["https://www.reddit.com/r/EnglishLearning/new/", "https://www.reddit.com/r/IELTS/new/"],
    sort: "new", maxPostsPerSource: 25, postedAfter: since(NOW - DAY),
    includeComments: false, includeNsfw: false, deduplicatePosts: true });
  // One run carries several searches. Empty and oversized searches are dropped.
  assert.deepEqual(redditSearches('"learn English" | title:ielts || x | ' + "a".repeat(101)), ['"learn English"', "title:ielts"]);
  assert.deepEqual(actorInput("apifyrs", { phrase: '"learn English" | title:ielts', lang: "en", checkpoint: "t:" + since(NOW - 2 * HOUR) }), {
    searchQueries: ['"learn English"', "title:ielts"], sort: "new", timeFilter: "week", maxPostsPerSource: 25,
    postedAfter: since(NOW - DAY), includeComments: false, includeNsfw: false, deduplicatePosts: true });
  // Batches of six wrap around the list; invalid entries are dropped.
  const list = "1,2,3,4,5,6,7,8";
  assert.deepEqual(groupBatch("groups 1", list), ["1", "2", "3", "4", "5", "6"]);
  assert.deepEqual(groupBatch("groups 2", list), ["7", "8", "1", "2", "3", "4"]);
  assert.deepEqual(groupBatch("groups 1", "a/b, ../x ,123, https://evil.example/x"), ["123"]);
  assert.deepEqual(groupBatch("groups 0", list), []);
  assert.deepEqual(groupBatch("groups 1", ""), []);
  const restore = env({ FACEBOOK_GROUPS: "111111,222222" });
  try {
    assert.deepEqual(actorInput("apifyfg", { phrase: "groups 1", lang: "en" }), {
      startUrls: [{ url: "https://www.facebook.com/groups/111111/" }, { url: "https://www.facebook.com/groups/222222/" }],
      maxItems: 10, viewOption: "CHRONOLOGICAL", onlyPostsNewerThanHours: 72, monitoringMode: true,
      compact: true, excludeEmptyFields: true });
  } finally { restore(); }
});

test("SYNTHETIC Reddit batches recover overflow, delayed communities and distinct posts at the same second", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const post = (id: number, age: number, subreddit = "IELTS") => ({
    type: "post", id: "syn" + id, subreddit, title: "SYNTHETIC I need help with English",
    createdAt: new Date(NOW - age).toISOString(),
  });
  for (const source of ["apifyrd", "apifyrs"]) {
    const a = adapter(source);
    const q = { phrase: source === "apifyrd" ? "IELTS TOEFL" : "ielts | toefl", lang: "en" };
    const rows = Array.from({length:25}, (_, i) => post(i, HOUR + i * 1000));
    const first = redditPage(a.normalize(rows), undefined, rows.length, NOW);
    assert.equal(first.items.length,25);
    const start = NOW + 2 * HOUR;
    const secondRequest = actorInput(source, { ...q, checkpoint: first.checkpoint }, start);
    assert.ok("maxPostsPerSource" in secondRequest);
    assert.equal(secondRequest.maxPostsPerSource,50);
    assert.equal(secondRequest.postedAfter,new Date(NOW - DAY).toISOString());
    const next = [...rows,post(25,9 * HOUR),post(26,5 * HOUR,"TOEFL"),post(27,HOUR),post(27,HOUR),
      { ...post(28,HOUR), createdAt: undefined }, post(29,-DAY), post(30,2 * DAY)];
    const second = redditPage(a.normalize(next),first.checkpoint,next.length,start);
    assert.deepEqual(second.items.map(i => i.externalId),["t3_syn25","t3_syn26","t3_syn27"]);
    assert.equal(redditSince(second.checkpoint,start + 2 * HOUR),new Date(NOW).toISOString());
    const thirdRequest = actorInput(source,{ ...q, checkpoint: second.checkpoint },start + 2 * HOUR);
    assert.ok("maxPostsPerSource" in thirdRequest);
    assert.equal(thirdRequest.maxPostsPerSource,25);
    assert.equal(redditPage(a.normalize(next),second.checkpoint,next.length,start + 2 * HOUR).items.length,0);
    assert.equal(redditSince(first.checkpoint,NOW + 10 * DAY),new Date(NOW + 3 * DAY).toISOString());
  }
});

test("SYNTHETIC Reddit and Facebook group rows keep links canonical and drop unsafe rows", t => {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const at = new Date(NOW - HOUR).toISOString();
  const post = (over: object) => ({ type: "post", id: "syn006", subreddit: "EnglishLearning", title: "SYNTHETIC how do I",
    selfText: "practise speaking English?", author: "synthetic_user", createdAt: at, isStickied: false, isNSFW: false, ...over });
  const rd = adapter("apifyrd").normalize([post({}), post({ id: "syn007", author: "x" }), post({ id: "syn008", isStickied: true }),
    post({ id: "syn009", isNSFW: true }), post({ id: "T3_BAD/../" }), post({ id: "syn010", subreddit: "../evil" }),
    post({ id: "syn011", type: "comment" })]);
  assert.deepEqual(rd.map(i => i.externalId), ["t3_syn006", "t3_syn007"]);
  assert.equal(rd[0].url, "https://www.reddit.com/r/EnglishLearning/comments/syn006/");
  assert.equal(rd[0].text, "SYNTHETIC how do I practise speaking English?");
  assert.equal(rd[0].published, at);
  assert.equal(rd[0].authorUrl, "https://www.reddit.com/user/synthetic_user");
  // A name Reddit would not issue is kept out of the profile link.
  assert.equal(rd[1].authorUrl, undefined);
  // Search results come from any community, profile posts included, in the same shape.
  const rs = adapter("apifyrs").normalize([post({ subreddit: "u_synthetic_user" }), post({ id: "syn012", subreddit: "../evil" })]);
  assert.deepEqual(rs.map(i => i.url), ["https://www.reddit.com/r/u_synthetic_user/comments/syn006/"]);
  // Only learner communities let a bare language question count; a search result must ask for help itself.
  const ask = (text: string, source: string) => classify({ text, synthetic: true, published: at }, false, 50, undefined, NOW, source).qualified;
  assert.equal(ask("Is this correct?", "apifyrd"), true);
  assert.equal(ask("Is this correct?", "apifyrs"), false);
  assert.equal(ask("I want to learn English. Can anyone suggest a tutor?", "apifyrs"), true);
  // Learners mention translating in their heads or without a tool. Asking for a translation is still not a lesson.
  assert.equal(ask("SYNTHETIC I need tips to improve my English. I write without translator help.", "apifyrd"), true);
  assert.equal(ask("SYNTHETIC I translate word for word from Portuguese in my head. Any tips?", "apifyrd"), true);
  assert.equal(ask("SYNTHETIC can someone translate this sentence for me?", "apifyrd"), false);
  assert.equal(ask("SYNTHETIC what is the best translation app?", "apifyrd"), false);
  const row = (over: object) => ({ id: "2000000000000042", text: "SYNTHETIC I need an English tutor",
    url: "https://www.facebook.com/groups/100000000000001/permalink/2000000000000042/",
    groupUrl: "https://www.facebook.com/groups/100000000000001/", time: at, author: "Synthetic", authorId: "300000000000001", ...over });
  const fg = adapter("apifyfg").normalize([row({}), row({ id: "2000000000000043", groupUrl: undefined, authorId: "../x" }),
    row({ id: "2000000000000044", groupUrl: "https://www.facebook.com/groups/100000000000001" }),
    row({ id: "abc" }), row({ id: "2000000000000045", groupUrl: "https://evil.example/groups/1/", url: "https://evil.example/x" })]);
  assert.deepEqual(fg.map(i => i.url), ["https://www.facebook.com/groups/100000000000001/posts/2000000000000042/",
    "https://www.facebook.com/groups/100000000000001/posts/2000000000000043/",
    "https://www.facebook.com/groups/100000000000001/posts/2000000000000044/"]);
  assert.equal(fg[0].authorUrl, "https://www.facebook.com/profile.php?id=300000000000001");
  assert.equal(fg[1].authorUrl, undefined);
  assert.equal(fg[0].published, at);
  assert.deepEqual(fg.map(i => fresh("apifyfg", i, NOW)), [true, true, true]);
});

test("SYNTHETIC a stale Apify balance cannot release any of four unpaid holds", () => {
  const restore = env({ APIFY_BUDGET_USD: "4.5" });
  try {
    const cycle = { start: NOW - 15 * DAY, end: NOW + 15 * DAY };
    const charge = { used: 4.1, cap: 4.5, run: 10, cycle };
    let last: ReturnType<typeof actorCommitment> | undefined;
    for (let i = 1; i <= 4; i++) {
      last = actorCommitment(charge, last, NOW);
      assert.equal(last.calls, 410 + 10 * i);
    }
    for (const used of [4.10, 4.3, 0]) {
      assert.throws(() => actorCommitment({ ...charge, used }, last, NOW), /quota exhausted/);
    }
    // Crossing Jan 1, a missing period, or an overlapping period cannot clear December charges.
    const nextMonth = Date.UTC(2027, 0, 1);
    assert.throws(() => actorCommitment(charge, last, nextMonth), /quota exhausted/);
    assert.throws(() => actorCommitment({ ...charge, cycle: undefined }, last, nextMonth), /quota exhausted/);
    const overlap = { start: NOW + DAY, end: NOW + 31 * DAY };
    assert.throws(() => actorCommitment({ ...charge, cycle: overlap }, last, nextMonth), /quota exhausted/);
    assert.throws(() => actorCommitment(charge, last, cycle.end), /Source paced/);
    assert.throws(() => actorCommitment(charge, undefined, cycle.end - 120_000), /Source paced/);
    const next = { start: cycle.end, end: cycle.end + 30 * DAY };
    assert.equal(actorCommitment({ ...charge, used: 0.02, cycle: next }, last, next.start).calls,12);
  } finally { restore(); }
});

test("SYNTHETIC pacing spreads the cap over the cycle and never exceeds it", () => {
  const start = Date.UTC(2026, 11, 1), end = Date.UTC(2027, 0, 1), month = end - start;
  // Day one: two days of lead (4.5 × 2 / 31 = 0.290) admit two 10-cent runs but not a third.
  assert.equal(apifyPace(0.19, 0.10, 4.5, start, end, start), true);
  assert.equal(apifyPace(0.20, 0.10, 4.5, start, end, start), false);
  // Mid-cycle the allowance follows the elapsed fraction.
  const mid = start + month / 2, allowed = 4.5 * (month / 2 + 2 * DAY) / month;
  assert.equal(apifyPace(allowed - 0.10, 0.10, 4.5, start, end, mid), true);
  assert.equal(apifyPace(allowed - 0.09, 0.10, 4.5, start, end, mid), false);
  // Headroom kept for a better-yielding actor.
  assert.equal(apifyPace(allowed - 0.10, 0.01, 4.5, start, end, mid, 0.10), false);
  // The last two days release the whole cap, but never more, even after the cycle ends.
  assert.equal(apifyPace(4.40, 0.10, 4.5, start, end, end - DAY), true);
  assert.equal(apifyPace(4.41, 0.10, 4.5, start, end, end - DAY), false);
  assert.equal(apifyPace(4.41, 0.10, 4.5, start, end, end + 5 * DAY), false);
  // Before the cycle starts nothing is allowed.
  assert.equal(apifyPace(0, 0.01, 4.5, start, end, start - 2 * DAY), false);
  // Without pacing the whole cap is open on day one, and never more.
  assert.equal(apifyPace(4.40, 0.10, 4.5, start, end, start, 0, false), true);
  assert.equal(apifyPace(4.41, 0.10, 4.5, start, end, start, 0, false), false);
});

test("SYNTHETIC usage cycle comes from Apify, else the UTC calendar month", () => {
  const cycle = { startAt: "2026-12-05T08:00:00.000Z", endAt: "2027-01-05T08:00:00.000Z" };
  assert.deepEqual(usageCycle(cycle, NOW), { start: Date.parse(cycle.startAt), end: Date.parse(cycle.endAt) });
  const month = { start: Date.UTC(2026, 11, 1), end: Date.UTC(2027, 0, 1) };
  for (const bad of [undefined, null, {}, { startAt: "x", endAt: "y" }, { ...cycle, endAt: "2026-12-10T00:00:00Z" },
    { ...cycle, startAt: "2026-12-05T08:00:00" }, { ...cycle, startAt: "2026-11-35T08:00:00Z" },
    { startAt: "2026-12-20T00:00:00Z", endAt: "2027-01-20T00:00:00Z" }, { startAt: "2026-11-01T00:00:00Z", endAt: "2026-12-01T00:00:00Z" }])
    assert.deepEqual(usageCycle(bad, NOW), month);
});

test("SYNTHETIC lower qualified yield per dollar leaves room for better actors", () => {
  const restore = env({ CONFIRMED_FREE_SOURCES: "apifyfb,apifyli,apifyxs,apifyig", APIFY_TOKEN: "SYNTHETIC" });
  try {
    // Qualified per dollar: Facebook 2/0.19, LinkedIn 2/0.12, X 0/0.03, Instagram unmeasured.
    const measured = [{ source: "apifyfb", qualified: 2, runs: 2 }, { source: "apifyli", qualified: 2, runs: 3 },
      { source: "apifyxs", qualified: 0, runs: 5 }];
    assert.equal(actorHeadroom("apifyig", measured), 0);
    assert.equal(actorHeadroom("apifyli", measured), 0.02);
    assert.equal(actorHeadroom("apifyfb", measured), 0.05);
    assert.equal(actorHeadroom("apifyxs", measured), 0.10);
    // An unconfigured or discontinued actor never holds budget back.
    process.env.CONFIRMED_FREE_SOURCES = "apifyxs,apifyx";
    assert.equal(actorHeadroom("apifyxs", measured), 0);
  } finally { restore(); }
});

test("SYNTHETIC X search dispatch: pace skip spends nothing, later pages skip seen posts", async t => {
  await migrate();
  t.after(() => pool.end());
  const restore = env({ CONFIRMED_FREE_SOURCES: "apifyxs", APIFY_TOKEN: "SYNTHETIC", APIFY_BUDGET_USD: "4.5" });
  const ledger = await one(pool, "select calls from api_usage where provider='apify:cents' and month=date_trunc('month',now())");
  const now = Date.now();
  let used = 3, runs: { url: string; body: any }[] = [], dataset: any[] = [];
  t.mock.method(globalThis, "fetch", async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    if (u === "https://api.apify.com/v2/users/me")
      return Response.json({ data: { plan: { id: "FREE", tier: "FREE", monthlyBasePriceUsd: 0, monthlyUsageCreditsUsd: 5 } } });
    if (u === "https://api.apify.com/v2/users/me/limits")
      return Response.json({ data: { current: { monthlyUsageUsd: used }, limits: { maxMonthlyUsageUsd: 5 },
        monthlyUsageCycle: { startAt: new Date(now - 2 * DAY).toISOString(), endAt: new Date(now + 28 * DAY).toISOString() } } });
    if (u.startsWith("https://api.apify.com/v2/acts/getanyapi~twitter-search-scraper/run-sync-get-dataset-items?")) {
      runs.push({ url: u, body: JSON.parse(String(init?.body)) });
      return Response.json(dataset);
    }
    throw Error("SYNTHETIC test blocked an unexpected request");
  });
  const reserved = () => one(pool, "select coalesce(sum(calls),0)::int n from api_usage where provider='search:apifyxs'");
  const source = adapter("apifyxs");
  const q = { phrase: "need English tutor", lang: "en" };
  const before = (await reserved()).n;
  try {
    await pool.query("update source_configs set retry_after=null where source='apifyxs'");
    // $3 used after 2 of 30 days: far ahead of pace, so no run and no reserved slot.
    await assert.rejects(source.discover(q), /Source paced/);
    assert.equal(runs.length, 0);
    assert.equal((await reserved()).n, before);
    used = 0;
    const tweet = (ms: number, n: number) => ({ id: snowflake(ms), text: "SYNTHETIC need English tutor " + n,
      authorUsername: "synthetic_" + n, createdUtc: Math.floor(ms / 1000) });
    dataset = [tweet(now - HOUR, 1), tweet(now - 2 * HOUR, 2)];
    const first = await source.discover(q);
    assert.equal(runs.length, 1);
    assert.match(runs[0].url, /[?&]maxTotalChargeUsd=0\.01(&|$)/);
    assert.match(runs[0].body.query, /^need English tutor -filter:retweets since:\d{4}-\d{2}-\d{2}$/);
    assert.equal(first.items.length, 2);
    dataset = [tweet(now - HOUR / 2, 3), ...dataset];
    const second = await source.discover({ ...q, checkpoint: first.checkpoint });
    assert.deepEqual(second.items.map(i => i.text), ["SYNTHETIC need English tutor 3"]);
    assert.equal((await reserved()).n, before + 2);
  } finally {
    restore();
    // Leave the shared test ledgers as found for later files.
    if (!before) await pool.query("delete from api_usage where provider='search:apifyxs'");
    if (ledger) await pool.query("update api_usage set calls=$1 where provider='apify:cents' and month=date_trunc('month',now())", [ledger.calls]);
    else await pool.query("delete from api_usage where provider='apify:cents' and month=date_trunc('month',now())");
  }
});
