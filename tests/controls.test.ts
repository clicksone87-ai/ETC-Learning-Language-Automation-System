import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { adapter, apifyBudget, meter, missing } from "../src/adapters.ts";
import { migrate, one, pool, tx, enqueue } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { sha } from "../src/intent.ts";
import { action } from "../src/workflow.ts";
import { readPage, reserveJina } from "../src/reader.ts";
import { execute } from "../src/worker.ts";
import { safeProfile } from "../src/contacts.ts";
import { gmailReady } from "../src/gmail.ts";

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
  process.env.APIFY_BUDGET_USD = "99999";
  const balance = (n: unknown) => async () => Response.json({data:{current:{monthlyUsageUsd:n}}});
  await apifyBudget(balance(4.4));
  for (const used of [4.41, 5, -1, null, ""]) await assert.rejects(apifyBudget(balance(used)));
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
  process.env.CONFIRMED_FREE_PROVIDERS = "";
  process.env.CONFIRMED_FREE_SOURCES = "searchapi";
  process.env.SEARCHAPI_API_KEY = "synthetic";
  process.env.DISCOVERY_ENABLED = "true";
  const query = await one(pool,"select id from discovery_queries where source='searchapi' limit 1");
  await pool.query("insert into api_usage values('search:searchapi','2025-01-01',100) on conflict do nothing");
  const job = await enqueue(pool,"discovery",{query:query.id},randomUUID(),10000,"searchapi");
  let requests = 0;
  await execute(async () => { requests++; return "{}"; });
  assert.equal(requests,0);
  assert.equal((await one(pool,"select error from worker_jobs where id=$1",[job.id])).error,"Source quota exhausted");
  process.env.DISCOVERY_ENABLED = "false";
  await pool.query("update api_usage set calls=279 where provider='lifetime:jina'");
  assert.equal((await Promise.all([reserveJina(pool),reserveJina(pool)])).filter(Boolean).length,1);
  const original = "SYNTHETIC. I need an English teacher for meetings " + randomUUID();
  const text = original + " Footer contact: help@footer.invalid";
  const web = await tx(d=>ingest(d,"google",[{text,synthetic:true}],undefined,undefined,undefined,
    {fetched:1,dated:0,fresh:1,original_lengths:{[sha(text)]:original.length}}));
  assert.equal((await one(pool,"select count(*)::int n from channels where opportunity=$1",[web.id])).n,0);
  const act = (a:object) => tx(d=>action(d,a));
  for (const [index,ref] of ["https://www.instagram.com/fixture_a/","https://instagram.com/fixture_b"].entries()) {
    const item = {text:"SYNTHETIC. I need English classes for job interviews "+randomUUID(),synthetic:true,authorUrl:ref};
    const { id } = await tx(d=>ingest(d,"manual",[item]));
    const ch = await one(pool,"select * from channels where opportunity=$1",[id]);
    assert.ok(ch.needs_permission && !ch.allowed);
    const permission = {action:"permission",lead:id,type:"Social",contact:ref,evidence:"SYNTHETIC permission"};
    await act(permission);
    const review = {action:"review",lead:id,service:"professional",qualified:true};
    await act(review);
    assert.ok((await act(review)).unchanged);
    assert.equal((await one(pool,"select count(*)::int n from worker_jobs where queue='writing' and payload->>'lead'=$1",[String(id)])).n,1);
    await act(index ? {action:"remove",id} : {action:"stage",id,stage:"Not interested"});
    await assert.rejects(act({action:"stage",id,stage:"Review"}));
    await assert.rejects(act({...permission,lead:web.id,contact:index?"https://www.instagram.com/fixture_b/":"https://instagram.com/fixture_a"}), /suppressed/);
  }
});
