import { test } from "node:test";
import assert from "node:assert/strict";
import { adapter, health, missing, tavilyAllowance } from "../src/adapters.ts";
import { dueQueries } from "../src/worker.ts";
import { migrate, one, pool } from "../src/db.ts";
import { nextPollSQL } from "../src/usage.ts";

test("SYNTHETIC discontinued X actor has no dispatch path, other Apify actors remain configured",async t=>{
  process.env.CONFIRMED_FREE_SOURCES="apifyx,apifyfb,apifyli";
  process.env.APIFY_TOKEN="SYNTHETIC";
  const calls=t.mock.method(globalThis,"fetch",async()=>Response.json({}));
  assert.deepEqual(missing("apifyx"),["DISCONTINUED_ACTOR"]);
  assert.deepEqual(missing("apifyfb"),[]);
  assert.deepEqual(missing("apifyli"),[]);
  assert.equal(health({id:"apifyx",enabled:true,authorized:true}),"Discontinued");
  await assert.rejects(adapter("apifyx").discover({lang:"zh",phrase:"SYNTHETIC"}),/configuration missing/);
  assert.equal(calls.mock.callCount(),0);
});

test("SYNTHETIC local search isolates timeouts from partial results, refusals and unknown responses",()=>{
  const source=adapter("search");
  const errors=[["demo","timeout"],["other","CAPTCHA"]];
  const parse=(unresponsive_engines:unknown)=>source.normalize({results:[],unresponsive_engines});
  assert.throws(()=>parse(errors),/Search engine access restricted/);
  assert.throws(()=>parse([["demo","timeout"],["other","timeout"]]),/Search engines timed out/);
  for(const v of [[["demo","timeout"],null],[["demo","unknown"]],[["demo","timeout","other"]]])
    assert.throws(()=>parse(v),/Search engines unavailable/);
  assert.equal(source.normalize({results:[{url:"https://fixture.invalid/page",title:"SYNTHETIC request"}],
    unresponsive_engines:errors}).length,1);
});

test("SYNTHETIC accelerated searches need verified remaining account and key credits",async()=>{
  const account={current_plan:"Researcher",plan_limit:1000,plan_usage:949,paygo_usage:0};
  const key={usage:949,limit:null};
  const read=(a:unknown,k:unknown)=>async()=>Response.json({account:a,key:k});
  await tavilyAllowance(read(account,key));
  for(const a of [undefined,{}, {...account,current_plan:"paid"},{...account,paygo_usage:1},
    {...account,paygo_limit:50},{...account,plan_usage:"0"},{...account,plan_usage:950}])
    await assert.rejects(tavilyAllowance(read(a,key)));
  for(const k of [undefined,{}, {...key,usage:950},{...key,limit:949},{...key,usage:-1}])
    await assert.rejects(tavilyAllowance(read(account,k)));
  await assert.rejects(tavilyAllowance(async()=>new Response(null,{status:429,headers:{"Retry-After":"172800"}})),/429/);
});

test("SYNTHETIC languages without leads in two weeks of searches wait behind productive ones",async t=>{
  assert.equal(new URL(process.env.DATABASE_URL!).pathname,"/etc_test");
  await migrate();
  const d=await pool.connect();
  t.after(async()=>{await d.query("rollback"); d.release();});
  await d.query("begin");
  await d.query("update sources set enabled=(id='tavily')");
  await d.query("update source_configs set retry_after=null, last_poll=null where source='tavily'");
  await d.query("update worker_jobs set state='done' where source='tavily'");
  await d.query("update discovery_queries set enabled=false where source='tavily'");
  const add=async(lang:string)=>(await one(d,"insert into discovery_queries(source,lang,phrase,enabled) values('tavily',$1,'SYNTHETIC '||$1,true) returning id",[lang])).id;
  const idle=await add("ro"), busy=await add("ja");
  // Forty empty searches two days ago, then forty that each found a lead an hour ago.
  await d.query("insert into discovery_runs(source,query_id,created) select 'tavily',$1,now()-interval '2 days' from generate_series(1,40)",[idle]);
  await d.query("insert into discovery_runs(source,query_id,created,qualified) select 'tavily',$1,now()-interval '1 hour',1 from generate_series(1,40)",[busy]);
  assert.equal((await dueQueries(d))[0].lang,"ja");
  // A language that was never searched still goes first.
  await add("sw");
  assert.equal((await dueQueries(d))[0].lang,"sw");
});

test("SYNTHETIC a paid actor query that read forty posts without a lead runs a quarter as often",async t=>{
  assert.equal(new URL(process.env.DATABASE_URL!).pathname,"/etc_test");
  await migrate();
  const d=await pool.connect();
  t.after(async()=>{await d.query("rollback"); d.release();});
  await d.query("begin");
  await d.query("update sources set enabled=(id='apifyfg')");
  await d.query("update source_configs set retry_after=null, last_poll=null where source='apifyfg'");
  await d.query("update worker_jobs set state='done' where source='apifyfg'");
  await d.query("update discovery_queries set enabled=false where source='apifyfg'");
  const q=(await one(d,"insert into discovery_queries(source,lang,phrase,enabled,interval_min) values('apifyfg','und','groups 99',true,120) returning id")).id;
  const run=(results:number,qualified=0)=>d.query("insert into discovery_runs(source,query_id,results,qualified) values('apifyfg',$1,$2,$3)",[q,results,qualified]);
  await run(39);
  assert.equal((await dueQueries(d))[0].poll_minutes,120);
  await run(1);
  assert.equal((await dueQueries(d))[0].poll_minutes,480);
  // One lead puts it back on its own interval.
  await run(5,1);
  assert.equal((await dueQueries(d))[0].poll_minutes,120);
});

test("SYNTHETIC cross-engine diversity and capped search pacing respect deferrals",async t=>{
  assert.equal(new URL(process.env.DATABASE_URL!).pathname,"/etc_test");
  await migrate();
  const d=await pool.connect();
  t.after(async()=>{await d.query("rollback"); d.release(); await pool.end();});
  await d.query("begin");
  await d.query("update sources set enabled=(id='tavily')");
  await d.query("update source_configs set retry_after=null, last_poll=null where source='tavily'");
  await d.query("update worker_jobs set state='done' where source='tavily'");
  await d.query("update discovery_queries set enabled=false where source='tavily'");
  await d.query("insert into discovery_queries(source,lang,phrase,enabled) values ('tavily','en','SYNTHETIC one',true), ('tavily','en','SYNTHETIC two',true)");
  const first=(await dueQueries(d))[0];
  assert.ok(first.phrase.startsWith("SYNTHETIC"));
  const other=await one(d,"insert into discovery_queries(source,lang,phrase) values('exa','en',$1) returning id",[first.phrase]);
  // Simulate real route history inside a rolled-back test transaction.
  await d.query("insert into discovery_runs(source,query_id) values('exa',$1)",[other.id]);
  const second=(await dueQueries(d))[0];
  assert.notEqual(second.id,first.id);
  await d.query("update discovery_queries set next_run=now()+interval '1 hour' where id=$1",[second.id]);
  assert.equal((await dueQueries(d))[0].id,first.id);
  await d.query("update source_configs set last_poll=now(),interval_min=48,monthly_cap=950 where source='tavily'");
  const get=async()=>(await one(d,"select extract(epoch from (("+nextPollSQL()+")-f.last_poll))/60 as n from source_configs f where source='tavily'")).n;
  process.env.TAVILY_PACE_FREE="false";
  assert.equal(+await get(),48);
  process.env.TAVILY_PACE_FREE="true";
  const paced=+await get();
  assert.ok(paced>=10 && paced<=48);
  assert.equal((await dueQueries(d)).length,0);
  // The configured interval is only the slowest cadence for a capped source.
  await d.query("update source_configs set interval_min=999 where source='tavily'");
  assert.ok(+await get()<999);
  await d.query("update source_configs set last_poll=null,retry_after=now()+interval '2 days' where source='tavily'");
  assert.equal((await dueQueries(d)).length,0);
  await d.query("update source_configs set retry_after=null where source='tavily'");
  await d.query("insert into api_usage values('search:tavily',date_trunc('month',now()),950) on conflict(provider,month) do update set calls=950");
  assert.equal((await dueQueries(d)).length,0);
});
