import { test } from "node:test";
import assert from "node:assert/strict";
import { ProviderHttpError } from "../src/http.ts";
import { randomUUID } from "node:crypto";
import { adapter, apifyBudget, meter, missing, xActorInput } from "../src/adapters.ts";
import { migrate, one, pool, tx, enqueue } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { library, sha } from "../src/intent.ts";
import { action } from "../src/workflow.ts";
import { readPage, reserveJina } from "../src/reader.ts";
import { execute, pipeline, runBatch, schedule } from "../src/worker.ts";
import { dmLink, extract, requestLink, safeProfile } from "../src/contacts.ts";
import { reserveActor, reserveReader, reserveSearch } from "../src/usage.ts";
import { gmailReady } from "../src/gmail.ts";

test("SYNTHETIC X actor uses a string timestamp and the supported Indonesian filter", t => {
  const now = Date.UTC(2026, 11, 18);
  t.mock.timers.enable({ apis: ["Date"], now });
  const query = { phrase: "SYNTHETIC", lang: "id" };
  assert.deepEqual(xActorInput(query), {
    searchTerms: ["SYNTHETIC -filter:retweets"], queryType: "Latest", maxItems: 20,
    lang: "in", since_time: String(now / 1000 - 7 * 86400),
  });
  assert.equal(query.lang, "id");
  assert.equal(xActorInput({ ...query, lang: "ur" }).lang, "ur");
});

test("SYNTHETIC copied variable assignment is not a Gmail password", () => {
  process.env.GMAIL_USER = "synthetic@example.org";
  process.env.GMAIL_APP_PASSWORD = "OTHER_VARIABLE=";
  assert.equal(gmailReady(), false);
  delete process.env.GMAIL_APP_PASSWORD;
});

test("SYNTHETIC keys alone do not enable metered routes, reserve full charge", async () => {
  process.env.CONFIRMED_FREE_SOURCES = "";
  process.env.SERPER_API_KEY = process.env.EXA_API_KEY = "synthetic";
  assert.equal(meter("google"), undefined);
  assert.deepEqual(missing("exa"), ["CONFIRMED_FREE_SOURCES"]);
  process.env.CONFIRMED_FREE_SOURCES = "serper,exa";
  assert.equal(meter("google"), "serper");
  assert.deepEqual(missing("exa"), []);
  process.env.SCRAPINGBEE_API_KEY = "synthetic";
  process.env.CONFIRMED_FREE_SOURCES = "scrapingbee";
  for (const value of ["0","1","66","67","1.1","NaN","Infinity"]) {
    process.env.SCRAPINGBEE_TRIAL_CALLS = value;
    assert.equal(meter("google"), ["1","66"].includes(value) ? "scrapingbee" : undefined);
  }
  process.env.APIFY_BUDGET_USD = "4.5";
  const free = {id:"FREE",tier:"FREE",monthlyBasePriceUsd:0,monthlyUsageCreditsUsd:5};
  const balance = (n: unknown, plan: unknown = free, limit: unknown = 5) =>
    async (url: string | URL | Request) => Response.json({data:String(url).endsWith("/limits")
      ? {current:{monthlyUsageUsd:n},limits:{maxMonthlyUsageUsd:limit}} : {plan}});
  for (const plan of [null, {}, {...free,id:"PAID"}, {...free, tier:"PAID"},
    {...free,monthlyBasePriceUsd:1}, {...free,monthlyUsageCreditsUsd:0}])
    await assert.rejects(apifyBudget(balance(0,plan)),/Free plan not verified/);
  for (const limit of [null,0,"5",-1])
    await assert.rejects(apifyBudget(balance(0,free,limit)),/Free plan not verified/);
  // The local budget can be lower than either provider limit.
  assert.equal((await apifyBudget(balance(4.4))).cap,4.5);
  await apifyBudget(balance(4.4,free,10));
  for (const used of [4.41, 5, -1, null, ""]) await assert.rejects(apifyBudget(balance(used)));
  // Increasing the budget and account limit does not authorize paid usage.
  process.env.APIFY_BUDGET_USD = "9.5";
  assert.equal((await apifyBudget(balance(4.9,free,10))).cap,5);
  await assert.rejects(apifyBudget(balance(4.91,free,10)),/quota exhausted/);
  await assert.rejects(apifyBudget(balance(9.4,free,10)),/quota exhausted/);
  assert.equal((await apifyBudget(balance(1.9,free,2))).cap,2);
  await assert.rejects(apifyBudget(balance(1.91,free,2)),/quota exhausted/);
  assert.equal((await apifyBudget(balance(4.99,free,10),1)).cap,5);
  await assert.rejects(apifyBudget(balance(4.99001,free,10),1),/quota exhausted/);
  for (const invalid of ["0","-1","NaN","Infinity"]) {
    process.env.APIFY_BUDGET_USD = invalid;
    await assert.rejects(apifyBudget(balance(0)),/quota exhausted/);
  }
  process.env.APIFY_BUDGET_USD = "4.5";
});

test("SYNTHETIC email grants never extract a suffix of another address", () => {
  const emails = (value: string) => extract("SYNTHETIC " + value).filter(c => c.channel === "Email").map(c => c.ref);
  assert.deepEqual(emails("o'brien@fixture.invalid."), ["o'brien@fixture.invalid"]);
  assert.deepEqual(emails("<Name+tag@fixture.invalid>"), ["name+tag@fixture.invalid"]);
  for (const ref of ["a@b@fixture.invalid", "test..user@fixture.invalid", "汉user@fixture.invalid",
    "name#part@fixture.invalid", "name@fixture.invalid_bad", "https://fixture.invalid/?q=name@fixture.invalid"]) {
    assert.deepEqual(emails(ref), []);
  }
});

test("SYNTHETIC message links require the full intended profile URL", () => {
  const other = "https://linkedin.com/reddit.com/u/syn_a";
  assert.equal(dmLink(other, "SYNTHETIC"), other);
  for (const ref of ["https://facebook.com/groups/123/posts/456","https://bsky.app/profile/synthetic/post/123",
    "https://linkedin.com/posts/fixture","https://reddit.com/user/syn_a/comments", "https://instagram.com/./syn_a",
    "https://x.com/./syn_old", "https://twitter.com/%2e/syn_old", "https://t.me/./syn_old", "https://telegram.me/../syn_old",
    "https://reddit.com/u/abcdefghijklmnopqrstuvwxyz", "https://ig.me/m/syn_a?extra=1"]) {
    assert.equal(safeProfile(ref), false);
    assert.equal(dmLink(ref, "SYNTHETIC"), ref);
  }
  for (const [profile, alias] of [["https://instagram.com/syn_a", "https://ig.me/m/syn_a"],
    ["https://www.reddit.com/user/syn_a/", "https://reddit.com/u/syn_a"]]) {
    assert.ok(safeProfile(profile) && safeProfile(alias));
    assert.equal(dmLink(profile, "SYNTHETIC"), dmLink(alias, "SYNTHETIC"));
  }
});

test("SYNTHETIC unsafe profiles and reader credentials are withheld", async () => {
  for (const url of ["https://127.0.0.1/u/name","https://user:pass@instagram.com/test","https://foo.local/@name","javascript:alert(1)"])
    assert.equal(safeProfile(url), false);
  const seen: string[] = [];
  const d: any = { query: async () => ({ rows: [{calls:1}] }) };
  process.env.SYNTHETIC_READER = "yes";
  const list = [{name:"fixture",key:"SYNTHETIC_READER",cap:1,read:async (url:string) => {seen.push(url); return "x".repeat(100);}}];
  for (const url of ["https://127.0.0.1/x","https://u:p@example.org","https://example.org/test?private=1&token=test#fragment"])
    await readPage(d,url,list);
  assert.deepEqual(seen,["https://example.org/test"]);
});

test("SYNTHETIC ranked Instagram feed retains dated items after old checkpoint", async (t) => {
  process.env.SCRAPERS_URL = "http://synthetic.invalid";
  t.mock.method(globalThis,"fetch",async () => Response.json({items:["old","new"].map(externalId => ({
    externalId,text:"SYNTHETIC request",synthetic:true,published:new Date().toISOString(),
  }))}));
  const result = await adapter("ighashtags").discover({phrase:"synthetic",lang:"en",checkpoint:"old"});
  assert.deepEqual(result.items.map(x=>x.externalId), ["old","new"]);
});

test("SYNTHETIC DB controls for budgets, untrusted page text, suppression and repeated decisions", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  t.after(() => pool.end());
  await t.test("SYNTHETIC busy worker refreshes health independently and stops at lease expiry", async t => {
    const age = () => pool.query("update heartbeats set seen=now()-interval '2 minutes'");
    const recent = async () => (await one(pool, `select count(*)::int n from heartbeats
      where name in ('worker','gmail-configured') and seen>now()-interval '1 minute'`)).n;
    process.env.GMAIL_USER = "synthetic@example.org";
    process.env.GMAIL_APP_PASSWORD = "SYNTHETIC";
    t.after(() => { delete process.env.GMAIL_APP_PASSWORD; });
    t.mock.timers.enable({ apis: ["setInterval", "Date"], now: Date.now() });
    await age();
    await runBatch(async () => {
      t.mock.timers.tick(15_000);
      return false;
    });
    assert.equal(await recent(), 2);
    await age();
    await runBatch(async () => {
      t.mock.timers.setTime(Date.now() + 240_000);
      t.mock.timers.tick(15_000);
      return false;
    });
    assert.equal(await recent(), 0);
    delete process.env.GMAIL_APP_PASSWORD;
    await assert.rejects(runBatch(async () => {
      t.mock.timers.tick(15_000);
      throw Error("SYNTHETIC failure");
    }), /SYNTHETIC failure/);
    assert.equal(await recent(), 1);
    assert.equal((await pool.query("select 1 from heartbeats where name='gmail-configured'")).rowCount, 0);
  });
  await t.test("SYNTHETIC extra lanes leave other queues alone and a held job keeps its lease", async () => {
    const started = (await one(pool, "select now() t")).t;
    const job = await tx((d) => enqueue(d, "maintenance", {}, "SYNTHETIC-lane-" + randomUUID(), 1000));
    const state = async () => (await one(pool, "select state from worker_jobs where id=$1", [job.id])).state;
    try {
      await execute(async () => "{}", pipeline);
      assert.equal(await state(), "ready");
      await pool.query("update worker_jobs set state='running',lease=now()-interval '1 minute' where id=$1", [job.id]);
      // A lane still working holds the row; only an abandoned job is handed back.
      const held = await pool.connect();
      try {
        await held.query("begin");
        await held.query("select 1 from worker_jobs where id=$1 for update", [job.id]);
        await schedule();
        assert.equal(await state(), "running");
      } finally {
        await held.query("rollback");
        held.release();
      }
      await schedule();
      assert.equal(await state(), "ready");
      // A second ingest waits for the running one instead of queueing on its lock.
      await pool.query("update worker_jobs set queue='dedup',state='running',lease=now()+interval '4 minutes' where id=$1", [job.id]);
      const next = await tx((d) => enqueue(d, "dedup", {}, "SYNTHETIC-lane-" + randomUUID(), 1000));
      try {
        await execute(async () => "{}", pipeline);
        assert.equal((await one(pool, "select state from worker_jobs where id=$1", [next.id])).state, "ready");
      } finally {
        await pool.query("delete from worker_jobs where id=$1", [next.id]);
      }
    } finally {
      await pool.query("delete from worker_jobs where id=$1 or (key like 'sweep:%' and created>=$2)", [job.id, started]);
    }
  });
  process.env.CONFIRMED_FREE_PROVIDERS = "";
  process.env.CONFIRMED_FREE_SOURCES = "searchapi";
  process.env.SEARCHAPI_API_KEY = "synthetic";
  process.env.DISCOVERY_ENABLED = "true";
  await t.test("expanded terms preserve disabled languages and sources on restart", async () => {
    const lang = "es";
    const tags = await pool.query("update discovery_queries set enabled=false where source='mastodon' and lang=$1 and enabled returning id", [lang]);
    assert.ok(tags.rows.length);
    const deleted = await one(pool, "delete from discovery_queries where source='mastodon' and phrase='preparacionielts' returning *");
    try {
      await migrate();
      const result = await one(pool, `select count(*)::int n from discovery_queries
        where enabled and ((source='mastodon' and lang=$1) or source='youtube')`, [lang]);
      assert.equal(result.n,0);
      assert.equal((await one(pool, "select count(distinct lang)::int n from discovery_queries where source='exa' and enabled and phrase like '%IELTS%'")).n,library.length);
    } finally {
      await pool.query("update discovery_queries set enabled=true where id=any($1::int[])", [tags.rows.map(r => r.id)]);
      if (deleted) await migrate();
    }
  });
  await t.test("SYNTHETIC local search rotates after format errors and honors upstream waits", async t => {
    const q = await one(pool, "select id from discovery_queries where source='search' and enabled limit 1");
    const prev = process.env.SEARX_URL;
    process.env.SEARX_URL = "http://searxng:8080/search";
    let mode = 0;
    t.mock.method(globalThis, "fetch", async () => mode === 0
      ? Response.json({results:[null]})
      : mode === 2 ? Response.json({results:[],unresponsive_engines:[["demo","timeout"]]})
      : mode === 3 ? Response.json({results:[],unresponsive_engines:[["demo","CAPTCHA"],["other","timeout"]]})
      : new Response(null,{status:429,headers:{"Retry-After":"172800"}}));
    try {
      for (const [failures,minutes] of [[0,10],[1,20],[2,40],[3,60],[4,2880],[5,1440]]) {
        await pool.query("update source_configs set failures=$1,retry_after=null where source='search'",[failures]);
        mode = [0,0,2,0,1,3][failures];
        const job = await enqueue(pool,"discovery",{query:q.id},randomUUID(),10000,"search");
        await execute();
        const actual = await one(pool, `select w.state,w.error,round(extract(epoch from f.retry_after-now())/60)::int as minutes
          from worker_jobs w join source_configs f on f.source=w.source where w.id=$1`,[job.id]);
        assert.deepEqual(actual,{state:"dead",error:["Invalid search response","HTTP 429","Search engines timed out","Search engine access restricted"][mode],minutes});
      }
    } finally {
      if (prev) process.env.SEARX_URL=prev; else delete process.env.SEARX_URL;
      await pool.query("update source_configs set failures=0,retry_after=null where source='search'");
    }
  });
  await t.test("SYNTHETIC verified Tavily search asks for 20 Facebook group posts at basic depth",async t=>{
    Object.assign(process.env,{TAVILY_PACE_FREE:"true",TAVILY_API_KEY:"SYNTHETIC",CONFIRMED_FREE_SOURCES:"tavily"});
    const requests:string[]=[];
    let body:any;
    t.mock.method(globalThis,"fetch",async(url:URL|string,opts:RequestInit)=>{
      requests.push(String(url));
      if(String(url).endsWith("/usage")) return Response.json({
        account:{current_plan:"Researcher",plan_limit:1000,plan_usage:55,paygo_usage:0},key:{usage:40}
      });
      body=JSON.parse(String(opts.body));
      return Response.json({results:[]});
    });
    try {
      await adapter("tavily").discover({phrase:"SYNTHETIC IELTS",lang:"en"});
      assert.deepEqual(requests,["https://api.tavily.com/usage","https://api.tavily.com/search"]);
      assert.equal(body.search_depth,"basic");
      assert.equal(body.auto_parameters,false);
      assert.equal(body.time_range,"week");
      assert.equal(body.max_results,20);
      assert.equal(body.query,"SYNTHETIC IELTS");
      assert.deepEqual(body.include_domains,["facebook.com/groups"]);
    } finally {
      delete process.env.TAVILY_PACE_FREE;
      delete process.env.TAVILY_API_KEY;
      process.env.CONFIRMED_FREE_SOURCES="searchapi";
    }
  });
  await t.test("two-week Exa and You search windows still require dates", async t => {
    const now = Date.UTC(2026,11,18,12);
    t.mock.timers.enable({apis:["Date"],now});
    process.env.CONFIRMED_FREE_SOURCES = "searchapi,exa,you";
    process.env.EXA_API_KEY = process.env.YOU_API_KEY = "synthetic";
    const query = {phrase:"SYNTHETIC IELTS",lang:"es"};
    let sent = false;
    t.mock.method(globalThis, "fetch", async (_url: string, request: RequestInit) => {
      sent = true;
      assert.equal(JSON.parse(String(request.body)).startPublishedDate, "2026-12-04T12:00:00.000Z");
      return Response.json({results:[]});
    });
    await adapter("exa").discover(query);
    assert.ok(sent);
    await adapter("you", async u => {
      assert.equal(u.searchParams.get("freshness"),"2026-12-04to2026-12-18");
      return JSON.stringify({results:{web:[]}});
    }).discover(query);
    process.env.CONFIRMED_FREE_SOURCES = "searchapi";
  });
  const query = await one(pool,"select id from discovery_queries where source='searchapi' limit 1");
  await t.test("only one competing search can reserve the final lifetime slot", async () => {
    await pool.query(`insert into api_usage values
      ('search:searchapi',date_trunc('month',now())-interval '1 month',98),
      ('search:searchapi',date_trunc('month',now()),1)`);
    const reserve = () => reserveSearch("searchapi","searchapi");
    assert.equal((await Promise.all([reserve(),reserve()])).filter(Boolean).length,1);
    assert.equal((await one(pool, "select sum(calls)::int n from api_usage where provider='search:searchapi'")).n,100);
  });
  await t.test("shared search and reader reservations respect the provider cooldown", async () => {
    await pool.query("update source_configs set retry_after=now()+interval '1 day' where source='firecrawl'");
    try {
      assert.equal(await reserveReader(pool,"firecrawl",150),false);
      assert.equal(await reserveSearch("firecrawl","firecrawl"),false);
      assert.equal((await one(pool, "select count(*)::int n from api_usage where provider in ('firecrawl','search:firecrawl')")).n,0);
    } finally {
      await pool.query("update source_configs set retry_after=null where source='firecrawl'");
    }
  });
  await t.test("reader and search contend for a single shared allowance", async () => {
    await pool.query("insert into api_usage values('search:firecrawl',date_trunc('month',now()),279)");
    const results = await Promise.all([reserveSearch("firecrawl","firecrawl"),reserveReader(pool,"firecrawl",150)]);
    assert.equal(results.filter(Boolean).length,1);
    assert.equal(await reserveReader(pool,"firecrawl",150),false);
    const limited = () => reserveReader(pool,"SYNTHETIC",1);
    assert.equal((await Promise.all([limited(),limited()])).filter(Boolean).length,1);
    assert.equal((await one(pool, "select calls from api_usage where provider='SYNTHETIC'")).calls,1);
  });
  await t.test("shared Apify plan limit pauses all actors without starting a run", async t => {
    const q = await one(pool, "select id from discovery_queries where source='apifyfb' and enabled limit 1");
    process.env.CONFIRMED_FREE_SOURCES = "searchapi,apifyfb";
    process.env.APIFY_TOKEN = "SYNTHETIC";
    const calls = t.mock.method(globalThis,"fetch",async () =>
      new Response(null, { status:429, headers:{"Retry-After":"172800"} }));
    try {
      await pool.query("update source_configs set retry_after=null where source like 'apify%'");
      const attempt = await enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "apifyfb");
      await execute();
      assert.equal(calls.mock.callCount(),1);
      assert.equal((await one(pool,"select error from worker_jobs where id=$1",[attempt.id])).error,"HTTP 429");
      assert.equal((await one(pool, "select count(*)::int n from source_configs where source like 'apify%' and retry_after>now()+interval '47 hours'")).n,8);
      assert.equal((await one(pool,"select count(*)::int n from api_usage where provider='apify:cents'")).n,0);
    } finally {
      delete process.env.APIFY_TOKEN;
      process.env.CONFIRMED_FREE_SOURCES = "searchapi";
      await pool.query("update source_configs set retry_after=null,failures=0 where source like 'apify%'");
    }
  });
  await t.test("SYNTHETIC a Tavily rate limit pauses for minutes instead of a day", async t => {
    const q = await one(pool, "select id from discovery_queries where source='tavily' and enabled limit 1");
    process.env.CONFIRMED_FREE_SOURCES = "searchapi,tavily";
    process.env.TAVILY_API_KEY = "SYNTHETIC";
    t.mock.method(globalThis,"fetch",async () => new Response(null, { status:429 }));
    try {
      await pool.query("update source_configs set retry_after=null,failures=0 where source='tavily'");
      const attempt = await enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "tavily");
      await execute();
      assert.deepEqual(await one(pool, `select w.state,w.error,round(extract(epoch from f.retry_after-now())/60)::int as minutes
        from worker_jobs w join source_configs f on f.source=w.source where w.id=$1`,[attempt.id]),
        {state:"dead",error:"HTTP 429",minutes:10});
    } finally {
      delete process.env.TAVILY_API_KEY;
      process.env.CONFIRMED_FREE_SOURCES = "searchapi";
      await pool.query("update source_configs set retry_after=null,failures=0 where source='tavily'");
    }
  });
  await t.test("SYNTHETIC a DNS failure pauses a source for minutes as a network problem", async t => {
    const q = await one(pool, "select id from discovery_queries where source='tavily' and enabled limit 1");
    process.env.CONFIRMED_FREE_SOURCES = "searchapi,tavily";
    process.env.TAVILY_API_KEY = "SYNTHETIC";
    t.mock.method(globalThis,"fetch",async () => {
      throw Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error("getaddrinfo EAI_AGAIN api.tavily.com"), { code: "EAI_AGAIN" }) });
    });
    try {
      await pool.query("update source_configs set retry_after=null,failures=0 where source='tavily'");
      const attempt = await enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "tavily");
      await execute();
      assert.deepEqual(await one(pool, `select w.state,w.error,round(extract(epoch from f.retry_after-now())/60)::int as minutes
        from worker_jobs w join source_configs f on f.source=w.source where w.id=$1`,[attempt.id]),
        {state:"dead",error:"Network unavailable",minutes:10});
    } finally {
      delete process.env.TAVILY_API_KEY;
      process.env.CONFIRMED_FREE_SOURCES = "searchapi";
      await pool.query("update source_configs set retry_after=null,failures=0 where source='tavily'");
    }
  });
  await t.test("SYNTHETIC a DuckDuckGo engine refusal pauses minutes and moves to another phrase", async t => {
    const q = await one(pool, "select id from discovery_queries where source='duckduckgo' and enabled limit 1");
    process.env.SCRAPERS_URL = "http://synthetic.invalid";
    t.mock.method(globalThis,"fetch",async () => Response.json({error:"Source request failed"},{status:502}));
    try {
      for (const [failures,minutes] of [[0,10],[2,40],[5,60]]) {
        await pool.query("update source_configs set failures=$1,retry_after=null where source='duckduckgo'",[failures]);
        const attempt = await enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "duckduckgo");
        await execute();
        assert.deepEqual(await one(pool, `select w.state,w.error,round(extract(epoch from f.retry_after-now())/60)::int as minutes
          from worker_jobs w join source_configs f on f.source=w.source where w.id=$1`,[attempt.id]),
          {state:"dead",error:"HTTP 502",minutes});
      }
    } finally {
      await pool.query("update source_configs set retry_after=null,failures=0 where source='duckduckgo'");
    }
  });
  await t.test("competing actors cannot reuse a stale balance", async () => {
    const attempts = await Promise.allSettled([reserveActor(4.40,4.5),reserveActor(4.40,4.5)]);
    assert.equal(attempts.filter(x => x.status === "fulfilled").length,1);
    // A balance lagging by less than the runs in flight cannot take the last run.
    await assert.rejects(reserveActor(4.30,4.5), /quota exhausted/);
    assert.equal((await one(pool, "select calls from api_usage where provider='apify:cents'")).calls,450);
    await assert.rejects(reserveActor(0,4.5), /quota exhausted/);
    await pool.query("delete from api_usage where provider='apify:cents'");
    const burst = await Promise.allSettled(Array.from({length:8}, () => reserveActor(4.10,4.5)));
    assert.equal(burst.filter(x => x.status === "fulfilled").length,4);
    for (const result of burst) if (result.status === "rejected")
      assert.match(result.reason.message, /Source quota exhausted/);
    assert.equal((await one(pool, "select calls from api_usage where provider='apify:cents'")).calls,450);
    // A calendar rollover in the same provider cycle must preserve all holds.
    await pool.query(`update api_usage set month=date_trunc('month',now())-interval '1 month'
      where provider='apify:cents'`);
    await assert.rejects(reserveActor(4.10,4.5), /quota exhausted/);
    const now = Date.now(), day = 86400000;
    await pool.query(`update api_usage set apify_held_at=now()-interval '3 days', apify_cycle_end=now()-interval '2 days'
      where provider='apify:cents'`);
    await reserveActor(0.02,4.5,8,{start:now-day,end:now+29*day});
    assert.equal((await one(pool,`select calls from api_usage where provider='apify:cents'
      order by month desc limit 1`)).calls,10);
    await pool.query("delete from api_usage where provider='apify:cents'");
    await reserveActor(0,4.5,1);
    assert.equal((await one(pool, "select calls from api_usage where provider='apify:cents'")).calls,1);
    await pool.query("delete from api_usage where provider='apify:cents'");
  });
  const job = await enqueue(pool,"discovery",{query:query.id},randomUUID(),10000,"searchapi");
  let requests = 0;
  await execute(async () => { requests++; return "{}"; });
  assert.equal(requests,0);
  assert.equal((await one(pool,"select error from worker_jobs where id=$1",[job.id])).error,"Source quota exhausted");
  await t.test("manual discovery retry waits for the active source cooldown", async () => {
    await pool.query("update worker_jobs set state='ready',run_at=now() where id=$1", [job.id]);
    await execute(async () => { requests++; return "{}"; });
    const waiting = await one(pool,"select state,attempts from worker_jobs where id=$1",[job.id]);
    assert.deepEqual(waiting,{state:"ready",attempts:1});
    assert.equal(requests,0);
    await pool.query("update worker_jobs set state='dead' where id=$1",[job.id]);
  });
  await t.test("provider deadlines survive manual retries and older dedup work", async () => {
    const q = await one(pool, "select id from discovery_queries where source='lemmy' and enabled limit 1");
    const start = async () => {
      await pool.query("update source_configs set retry_after=null,failures=0 where source='lemmy'");
      return enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "lemmy");
    };
    // Stage one batch first, then process a newer job with higher priority.
    const staged = await start();
    await execute(async () => "{}");
    assert.equal((await one(pool,"select state from worker_jobs where id=$1",[staged.id])).state,"done");
    for (const [status,wait,minutes] of [[503,"7200",120],[503,"bad",30],[429,"10",1440],[429,"172800",2880]] as const) {
      const next = await start();
      await pool.query("update worker_jobs set priority=20000 where id=$1",[next.id]);
      await execute(async () => { throw new ProviderHttpError(status, wait); });
      const read = () => one(pool, `select w.state,w.error,w.attempts,f.failures,
        round(extract(epoch from f.retry_after-now())/60)::int as minutes from worker_jobs w
        join source_configs f on f.source=w.source where w.id=$1`,[next.id]);
      const expected = {state:status === 429 ? "dead" : "ready",error:"HTTP "+status,attempts:1,failures:1,minutes};
      assert.deepEqual(await read(), expected);
      await pool.query("update worker_jobs set state='ready',run_at=now() where id=$1", [next.id]);
      let attempts = 0;
      const fake = async () => { attempts++; return "{}"; };
      if (wait === "7200") {
        for (let i=0; i<3; i++) assert.ok(await execute(fake));
        assert.equal((await one(pool,"select count(*)::int n from staging where query_id=$1",[q.id])).n,0);
      }
      await execute(fake);
      assert.deepEqual(await read(), {...expected,state:"ready"});
      assert.equal(attempts,0);
      await pool.query("update worker_jobs set state='dead' where id=$1",[next.id]);
    }
  });
  await t.test("payment-required stops retries on the first response and pauses the route", async () => {
    // Earlier API fixtures may have fed XML to Lemmy and left a cooldown.
    await pool.query("update source_configs set retry_after=null,failures=0 where source='lemmy'");
    const q = await one(pool, "select id from discovery_queries where source='lemmy' and enabled limit 1");
    const first = await enqueue(pool, "discovery", {query:q.id}, randomUUID(), 10000, "lemmy");
    await execute(async () => { throw new Error("HTTP 402"); });
    const result = await one(pool, `select w.state,w.error,w.attempts,
      f.retry_after > now()+interval '23 hours' as paused from worker_jobs w
      join source_configs f on f.source=w.source where w.id=$1`, [first.id]);
    assert.deepEqual(result,{state:"dead",error:"HTTP 402",attempts:1,paused:true});
  });
  process.env.DISCOVERY_ENABLED = "false";
  await pool.query("update api_usage set calls=279 where provider='lifetime:jina'");
  assert.equal((await Promise.all([reserveJina(pool),reserveJina(pool)])).filter(Boolean).length,1);
  await t.test("SYNTHETIC an urgent peer invitation never grants contact or queues writing",async ()=>{
    const entry={synthetic:true,published:new Date(Date.now()-60000).toISOString(),
      text:"Does anybody want to practise English with me tomorrow? Contact me at peer@fixture.invalid"};
    const lead=await tx(d=>ingest(d,"mastodon",[entry]));
    assert.equal(lead.candidates,1);
    assert.equal(lead.qualified,0);
    assert.equal((await one(pool,"select stage from opportunities where id=$1",[lead.id])).stage,"Review");
    assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[lead.id])).n,0);
    assert.equal((await one(pool,"select count(*)::int n from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(lead.id)])).n,0);
  });
  await t.test("SYNTHETIC explicit refusals and feed summaries cannot create automatic grants", async () => {
    for (const [source, refusal] of [["forum",""],["manual"," Please do not contact me."]]) {
      const text = "SYNTHETIC. I need help with my spoken English for work." + refusal + " learner@fixture.invalid " + randomUUID();
      // This checks permission. Avoid a future timestamp if the VM clock resynchronizes.
      const published = new Date(Date.now()-60_000).toISOString();
      const lead = await tx(d => ingest(d,source,[{text,synthetic:true,published}]));
      assert.equal((await one(pool, "select count(*)::int n from channels where opportunity=$1 and allowed",[lead.id])).n,0);
      assert.equal((await one(pool, "select count(*)::int n from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(lead.id)])).n,0);
    }
  });
  const original = "SYNTHETIC. I need an English teacher for meetings " + randomUUID();
  const text = original + " Footer contact: help@footer.invalid";
  const web = await tx(d=>ingest(d,"google",[{text,synthetic:true}],undefined,undefined,undefined,
    {fetched:1,dated:0,fresh:1,original_lengths:{[sha(text)]:original.length}}));
  assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[web.id])).n,0);
  const act = (a:object) => tx(d=>action(d,a));
  await t.test("SYNTHETIC verified contacts queue once, with a separate reply tied to the exact source", async () => {
    const url = "https://board.fixture.invalid/questions/" + randomUUID();
    for (const bad of ["https://google.com/goto?url=opaque","http://board.fixture.invalid/test",
      "https://127.0.0.1/x","https://user@board.fixture.invalid/x","https://board.fixture.invalid/url?target=foo",
      "https://google.co.uk/search?q=a","https://board.fixture.invalid/","https://wa.me/12025550179",
      "https://ig.me/m/fixture","https://bsky.app/profile/fixture","https://facebook.com/messages/t/123",
      "https://t.me/synthetic","https://instagram.com/user123","https://reddit.com/message/compose"]) assert.equal(requestLink(bad), null);
    assert.equal(requestLink(url),url);
    const {id:lead} = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC I need English coaching for my job interview next week. " + randomUUID(),url,synthetic:true,
    }]));
    const input = {action:"addContact",lead,type:"Platform reply",contact:url,evidence:"SYNTHETIC learner invited replies on this request"};
    await assert.rejects(act({...input,contact:url+"/other"}), /original request/);
    await assert.rejects(act({...input,evidence:"   "}));
    await assert.rejects(act({...input,type:"Social",contact:"https://instagram.com/p/wrong"}),/social profile/);
    for (const [type,contact] of [["Email","sample@fixture.invalid"],["WhatsApp","+12025550179"],
       ["Social","https://instagram.com/synthetic_contact"],["Platform reply",url]]) {
      const grant = {...input,type,contact};
      // Generic board URLs need their own invitation before a reply can be queued.
      await act(grant);
      await assert.rejects(act(grant), /already exists/);
      const h = await one(pool, "select * from channels where opportunity=$1 and channel=$2", [lead,type]);
      assert.ok(h.allowed);
      const job = await one(pool, "select count(*)::int n,min(payload->>'kind') kind from worker_jobs where queue='writing' and payload->>'channelId'=$1", [String(h.id)]);
      assert.deepEqual(job, {n:1,kind:type==="Email" ? "Medium" : "Short"});
      if (type === "Platform reply") {
        const draft = await act({action:"draft",lead,channelId:h.id,kind:"Short"});
        const sibling = await one(pool,"select id from channels where opportunity=$1 and channel='WhatsApp'",[lead]);
        await act({action:"revoke",id:sibling.id});
        assert.equal((await one(pool,"select allowed from channels where id=$1",[h.id])).allowed,false);
        await assert.rejects(act({action:"decision",draft:draft.id,decision:"Approved",body:"Synthetic reply"}));
        await assert.rejects(act({action:"draft",lead,channelId:h.id,kind:"Short"}));
      }
    }
    const refused = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC. I need help speaking English for my interview. Please do not contact me. "+randomUUID(),synthetic:true,
    }]));
    await assert.rejects(act({...input,type:"Email",lead:refused.id,contact:"no@fixture.invalid"}), /declines contact|record is closed/);
    assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[refused.id])).n,0);
    const profile = "https://instagram.com/synthetic_stale";
    const stale = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC. I want to improve my English for my job interview. "+randomUUID(),synthetic:true,authorUrl:profile,
    }]));
    const pending = await one(pool,"select * from channels where opportunity=$1",[stale.id]);
    await assert.rejects(act({...input,action:"permission",type:"Social",lead:stale.id,expectedChannel:pending.id,contact:profile+"_different"}), /contact changed/);
    assert.equal((await one(pool,"select allowed from channels where id=$1",[pending.id])).allowed,false);
    await pool.query("delete from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(lead)]);
  });
  await t.test("service assignment does not imply demand confirmation and rejection clears the label", async () => {
    const { id } = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC. I need English lessons to prepare for work "+randomUUID(),synthetic:true,
    }]));
    const review = {action:"review",lead:id,service:"professional",qualified:true};
    const confirmed = async () => (await one(pool,"select demand_confirmed_at from opportunities where id=$1",[id])).demand_confirmed_at;
    await act(review);
    assert.equal(await confirmed(),null);
    await act({action:"confirmDemand",id:id});
    assert.ok(await confirmed());
    await act({...review,service:null,qualified:false});
    assert.equal(await confirmed(),null);
    await assert.rejects(act({action:"confirmDemand",id:id}));
  });
  await t.test("a suppressed WhatsApp destination stays suppressed through formatting and retention", async () => {
    const { id } = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC. I need English tutoring for my work calls "+randomUUID(), synthetic:true,
    }]));
    const permission = {action:"permission",type:"WhatsApp",evidence:"SYNTHETIC grant",lead:id};
    await act({...permission,contact:"1 (202) 555-0123"});
    const phone = await one(pool,"select contact_ref from channels where opportunity=$1",[id]);
    assert.equal(phone.contact_ref,"+12025550123");
    await act({action:"remove",id});
    for (const contact of ["+12025550123","12025550123","+1 (202) 555-0123","1.202.555.0123"]) {
      await assert.rejects(act({...permission,lead:web.id,contact}), /suppressed/);
    }
    await assert.rejects(act({...permission,lead:web.id,contact:"mailto:12025550123"}));
    // A bare-number fingerprint can remain after its legacy channel was purged.
    await pool.query("insert into suppression_list values(contact_hash('12025550124')) on conflict do nothing");
    await assert.rejects(act({...permission,lead:web.id,contact:"+12025550124"}), /suppressed/);
    assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[web.id])).n,0);
  });
  await t.test("legacy social aliases remain suppressed after channel retention", async () => {
    const permission = {action:"permission",type:"Social",lead:web.id,evidence:"SYNTHETIC grant"};
    for (const [old, alias] of [["www.instagram.com/syn_old/", "ig.me/m/syn_old"],
      ["ig.me/m/syn_other", "instagram.com/syn_other"], ["reddit.com/u/syn_old", "www.reddit.com/user/Syn_old/"],
      ["www.twitter.com/syn_old/", "x.com/syn_old"], ["t.me/syn_old", "telegram.me/syn_old"]]) {
      await pool.query("insert into suppression_list values(contact_hash($1)) on conflict do nothing", ["https://"+old]);
      await assert.rejects(act({...permission, contact:"https://"+alias}), /suppressed/);
    }
    assert.equal((await one(pool,"select contact_suppressed('https://ig.me/m/syn_different') blocked")).blocked,false);
    const {id} = await tx(d=>ingest(d,"manual",[{
      text:"SYNTHETIC. I need English lessons for work https://ig.me/m/syn_old "+randomUUID(),synthetic:true,
    }]));
    assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[id])).n,0);
  });
  for (const [index,ref] of ["https://www.instagram.com/fixture_a/","https://instagram.com/fixture_b"].entries()) {
    const item = {text:"SYNTHETIC. I need English classes for job interviews "+randomUUID(),synthetic:true,authorUrl:ref};
    const { id } = await tx(d=>ingest(d,"manual",[item]));
    const ch = await one(pool,"select * from channels where opportunity=$1",[id]);
    assert.ok(ch.needs_permission && !ch.allowed);
    const permission = {action:"permission",lead:id,type:"Social",contact:ref,evidence:"SYNTHETIC permission"};
    const confirm = {action:"confirmDemand",id};
    await act(confirm);
    assert.equal((await one(pool,"select allowed from channels where id=$1",[ch.id])).allowed,false);
    assert.equal((await one(pool,"select count(*)::int n from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(id)])).n,0);
    await act(permission);
    const review = {action:"review",lead:id,service:"professional",qualified:true};
    await act(review);
    assert.ok((await act(review)).unchanged);
    assert.equal((await one(pool,"select count(*)::int n from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(id)])).n,1);
    await act(index ? {action:"remove",id} : {action:"stage",id,stage:"Not interested"});
    await assert.rejects(act({action:"stage",id,stage:"Review"}));
    await assert.rejects(act({...permission,lead:web.id,contact:"https://ig.me/m/fixture_"+(index?"b":"a")}), /suppressed/);
    await assert.rejects(act({...permission,lead:web.id,contact:index?"https://www.instagram.com/fixture_b/":"https://instagram.com/fixture_a"}), /suppressed/);
  }
});
