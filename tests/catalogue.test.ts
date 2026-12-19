import { test } from "node:test";
import assert from "node:assert/strict";
import { adapter, fresh } from "../src/adapters.ts";
import { refresh, render, learningFeed } from "../src/catalogue.ts";
import { ProviderHttpError } from "../src/http.ts";

test("SYNTHETIC SearXNG isolates malformed siblings and excludes incorrect dates", () => {
  const source = adapter("search");
  const hit = {title:"SYNTHETIC English tutor request",url:"https://fixture.invalid/post"};
  const badDate = {...hit, publishedDate:"2026-02-31T00:00:00Z"};
  assert.deepEqual(source.normalize({results:[null,{},badDate,hit]}).map(i=>i.url),[hit.url]);
  assert.deepEqual(source.normalize({results:[badDate]}),[]);
  for (const invalid of [{results:{}},{results:[null]},{results:[],unresponsive_engines:[["demo","timeout"]]}])
    for (const engine of [source, adapter("google")]) assert.throws(() => engine.normalize(invalid));
});

test("SYNTHETIC federated status links retain the seven-day cutoff via web and feed routes", () => {
  const now = Date.now();
  for (const path of ["/@sample/123", "/users/example/statuses/456?ref=sample"]) {
    const item = { synthetic:true, text:"SYNTHETIC lesson",url:"https://open.fixture.invalid" + path };
    for (const source of ["rss","tutor","community","forum","search"]) {
      assert.equal(fresh(source,item,now),source === "search"); // past-week search stands in for a date
      assert.equal(fresh(source,{...item,published:new Date(now-7*86400000).toISOString()},now),true);
      assert.equal(fresh(source,{...item,published:new Date(now-7*86400000-1).toISOString()},now),false);
    }
  }
});

test("SYNTHETIC social feed drops untraceable links and ignores update time", () => {
  process.env.FORUM_URL = "https://mastodon.social/tags/fixture.rss";
  const entry = (link:string) => "<entry><title>SYNTHETIC post</title><link href='"+link+"'/>" +
    "<updated>2026-01-01T01:00:00Z</updated></entry>";
  const rows = adapter("forum").normalize("<feed>" + entry("https://other.invalid/page") +
    entry("https://fed.fixture.invalid/@user/123") + "</feed>");
  assert.equal(rows.length,1);
  assert.equal(rows[0].published,undefined);
  assert.equal(fresh("forum",rows[0]),false);
});

test("SYNTHETIC resource catalogue retains references through cooldown and escapes displayed titles", async () => {
  const now = Date.now();
  let calls = 0;
  const lookup = async () => { calls++; throw new ProviderHttpError(429,"172800",now); };
  const previous = {status:"Updated",links:[{title:"<script>bad</script>",url:"https://fixture.invalid"}],next:0};
  const record = await refresh("gdelt",previous,now,lookup);
  assert.equal(record.status,"HTTP 429");
  assert.equal(record.next,now+172800000);
  assert.equal(await refresh("gdelt",record,now+86400000,lookup),record);
  assert.equal(calls,1);
  const page = render({gdelt:record});
  assert.ok(page.includes("&lt;script&gt;") && !page.includes("<script>"));
});

test("SYNTHETIC RSSHub uses a fixed educational route with no off-site links", async () => {
  const links = await learningFeed(async (url,options) => {
    assert.equal(url,"http://rsshub:1200/bbc/learningenglish/english-at-work?limit=5");
    assert.equal(options?.redirect,"error");
    const xml = ["https://www.bbc.co.uk/learningenglish/episode?token=private","https://evil.invalid","http://www.bbc.co.uk/learningenglish/","https://name@www.bbc.co.uk/learningenglish/","https://www.bbc.co.uk/news/"]
      .map(href=>"<item><title>SYNTHETIC notice</title><description>&lt;div&gt;extra text&lt;/div&gt;</description><link>"+href+"</link></item>").join("");
    return new Response("<rss><channel>"+xml+"</channel></rss>");
  });
  assert.deepEqual(links.map(x => x.title),["SYNTHETIC notice"]);
  assert.deepEqual(links.map(x => x.url),["https://www.bbc.co.uk/learningenglish/episode"]);
});
