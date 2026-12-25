import assert from "node:assert/strict";
import { test } from "node:test";
import { adapter, fresh, webEngines } from "../src/adapters.ts";
import { migrate, pool } from "../src/db.ts";
import { mentionsEnglishExam } from "../src/exams.ts";
import { library, phrases } from "../src/intent.ts";
import { conversationPhrases, learnerQueries, workplacePhrases } from "../src/searches.ts";
import { dueQueries } from "../src/worker.ts";

test("SYNTHETIC Google goto tokens cannot mask an undated social post or create a linkless lead", () => {
  const title = "SYNTHETIC English speaking request";
  const wrap = (target: string) => "https://www.google.com/goto?url=" + encodeURIComponent(target);
  const post = "https://bsky.app/profile/synthetic.invalid/post/123";
  const opaque = wrap("A".repeat(160));
  const direct = "https://fixture.invalid/request";
  for (const source of ["search", "google"]) {
    const parse = (urls: string[]) => adapter(source).normalize({results:urls.map(url => ({ title, url }))});
    assert.deepEqual(parse([opaque, "https://google.co.uk/url?q=opaque", "https://google.com.br/goto?url=opaque", "/goto?url=opaque", "http:///goto?url=opaque",
      "https://google.com/goto", wrap(wrap(post)), wrap("https://localhost/"),
      wrap("https://user:pass@fixture.invalid/"), wrap(direct) + "&q=" + encodeURIComponent(post)]), []);
    const hits = parse([opaque, wrap(post), wrap(direct + "?utm_source=test"), "https://fixture.invalid/goto?url=x"]);
    assert.deepEqual(hits.map(x => x.url), [post, direct, "https://fixture.invalid/goto?url=x"]);
    assert.equal(fresh(source, hits[0]), true); // past-week search stands in for a date
    const now = Date.now();
    assert.equal(fresh(source, { ...hits[0], published:new Date(now - 7 * 86400000).toISOString() }, now), true);
    assert.equal(fresh(source, { ...hits[0], published:new Date(now - 7 * 86400000 - 1).toISOString() }, now), false);
    const alternate = adapter(source).normalize({ results: [
      { title, url:opaque, link:direct }, { title, url:opaque, pretty_url:direct }, { title, link:post },
    ] });
    assert.deepEqual(alternate.map(x => x.url), [direct, post]);
  }
  for (const source of ["google","serpapi","searchapi"]) {
    const hits = adapter(source).normalize({ organic_results: [
      { title, link:opaque }, { title, link:opaque, url:direct }, { title, link:wrap(post) },
    ] });
    assert.deepEqual(hits.map(x => x.url), [direct, post]);
    assert.equal(fresh(source, hits[1]), true); // past-week search stands in for a date
  }
});

test("SYNTHETIC every web route filters opaque Google wrappers before host freshness checks", () => {
  const title = "SYNTHETIC English tutor request";
  const post = "https://www.facebook.com/synthetic/posts/321";
  const urls = ["https://google.com/goto?url=opaque", "https://google.com/url?q=" + encodeURIComponent(post)];
  const rows = urls.map(url => ({ title, url, link:url }));
  const payloads: Record<string, object> = {
    google: {organic:rows}, search: {results:rows}, duckduckgo: {items:urls.map(url => ({text:title, url}))},
    serpapi: {organic_results:rows}, searchapi: {organic_results:rows}, you: {results:{web:rows}},
    jina: {data:rows}, firecrawl: {data:{web:rows}}, crawl4ai: {rows}, contextdev: {results:rows},
    tavily: {results:rows}, exa: {results:rows},
  };
  for (const source of webEngines) {
    assert.ok(payloads[source], source);
    const hits = adapter(source).normalize(payloads[source]);
    assert.deepEqual(hits.map(x => x.url), ["https://facebook.com/synthetic/posts/321"], source);
    assert.equal(fresh(source, hits[0]), ["google","search","duckduckgo","serpapi","searchapi","tavily","firecrawl"].includes(source), source);
  }
});

test("SYNTHETIC short practice and tutor searches exist for every language", () => {
  const seeded = [...phrases, ...learnerQueries];
  const languages = new Set(seeded.map(q => q.lang));
  assert.equal(languages.size, library.length);
  for (const lang of languages) {
    const terms = seeded.filter(q => q.lang === lang && conversationPhrases.includes(q.phrase));
    assert.ok(new Set(terms.map(x => x.phrase)).size >= 2, lang);
    assert.ok(terms.every(q => !/whatsapp|gmail|@/i.test(q.phrase)), lang);
  }
  for (const lang of ["en","es","pt","it","ar"])
    assert.ok(learnerQueries.filter(q => q.lang === lang && workplacePhrases.includes(q.phrase)).length >= 2);
});

test("SYNTHETIC isolated planner rotates short posts, exams, workplace queries and general requests", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  const d = await pool.connect();
  t.after(async () => { await d.query("rollback"); d.release(); await pool.end(); });
  await d.query("begin");
  const sources = ["bluesky", "lemmy", "tavily"];
  await d.query("update sources set enabled=(id=any($1))", [sources]);
  await d.query("update source_configs set last_poll=null, retry_after=null, monthly_cap=null where source=any($1)", [sources]);
  await d.query("update source_credentials_metadata set authorized=true where source=any($1)", [sources]);
  await d.query("update worker_jobs set state='done' where source=any($1)", [sources]);
  await d.query("update discovery_queries set enabled=(lang='en'), next_run=now() where source=any($1)", [sources]);
  await d.query("update discovery_runs set synthetic=true");
  for (let turn = 0; turn < 4; turn++) {
    const due = await dueQueries(d);
    assert.equal(due.length, 3);
    for (const q of due) {
      if (q.source !== "tavily" && turn < 2) assert.ok(conversationPhrases.includes(q.phrase));
      if (q.source === "tavily" && turn === 1) assert.ok(workplacePhrases.includes(q.phrase));
      if (turn >= 2) assert.equal(mentionsEnglishExam(q.phrase), turn === 2);
      // Simulated route history is visible only to this transaction.
      await d.query("insert into discovery_runs(source, query_id) values($1,$2)", [q.source, q.id]);
      await d.query("update discovery_queries set next_run=now()+interval '1 hour' where id=$1", [q.id]);
    }
  }
});
