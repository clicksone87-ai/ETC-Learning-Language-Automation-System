import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/server.ts";
import { migrate, one, tx, pool, enqueue } from "../src/db.ts";
import { schedule, execute } from "../src/worker.ts";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { ingest } from "../src/ingest.ts";
test("PostgreSQL migrations, origin-guarded API, CRM, quota jobs and restart recovery", async (t) => {
  assert.equal(
    new URL(process.env.DATABASE_URL!).pathname,
    "/etc_test",
    "Use the dedicated test DB",
  );
  process.env.TRAINING_ENABLED = "true";
  await migrate();
  await migrate();
  await pool.query(
    "delete from worker_jobs where state in ('ready','running')",
  );
  const server = app().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await pool.end();
  });
  const base = "http://127.0.0.1:" + (server.address() as any).port + "/api/";
  const call = (path: string, body?: any) =>
    fetch(base + path, {
      headers: { "Content-Type": "application/json", "X-ETC": "1" },
      method: body ? "POST" : "GET",
      body: body ? JSON.stringify(body) : undefined,
    });
  const post = async (action: string, params: any = {}, status = 200) => {
    const r = await call("action", { action, ...params });
    const x: any = await r.json();
    assert.equal(r.status, status, action + " " + JSON.stringify(x));
    return x;
  };
  process.env.AI_LIMIT_MODE = "provider";
  await pool.query("insert into search_plans(provider,outcome,selected) values ('openrouter','HTTP 429',array['SYNTHETIC'])");
  const ops = await (await call("operations")).json();
  assert.ok(ops.sources.some((s:any)=>s.status==="Discontinued" && !s.retry && !s.nextPoll));
  const plan=ops.writers.find((w:any)=>w.id==="openrouter").plan;
  assert.equal(plan.outcome,"HTTP 429");
  assert.deepEqual(Object.keys(plan).sort(),["attempted","outcome","provider"]);
  await pool.query("delete from search_plans where provider='openrouter'");
  assert.ok(ops.writers.length > 0 && ops.writers.every((w:any) => w.managed && !w.limits.length));
  delete process.env.AI_LIMIT_MODE;
  // No login: cross-site and header-less writes must still be refused.
  assert.equal(
    (await fetch(base + "state", { headers: { origin: "http://evil.test" } }))
      .status,
    403,
  );
  assert.equal(
    (await fetch(base + "action", { method: "POST", body: "{}" })).status,
    403,
  );
  const state = async () => {
    const r = await call("state");
    assert.equal(r.status, 200);
    return (await r.json()) as any;
  };
  const before = await state();
  const nonce = randomUUID(),
    text = "I need an English teacher for interviews " + nonce,
    url = "https://example.org/" + nonce;
  const input = {
    source: "manual",
    item: { text, url, synthetic: true, published: new Date().toISOString() },
  };
  const first = await post("import", input),
    lead = first.id;
  assert.equal(first.qualified, 1);
  assert.equal(
    (await post("import", { ...input, source: "csv" })).duplicates,
    1,
  );
  assert.equal(
    (
      await post("import", {
        ...input,
        item: {
          ...input.item,
          text: "Other text " + nonce,
          url: url + "?utm_source=abc",
        },
      })
    ).duplicates,
    1,
  );
  // The automatic reply on the post is tested in auto-drafts. Remove it to test contacts added by hand.
  assert.ok(await one(pool, "select 1 from channels where opportunity=$1 and channel='Platform reply' and allowed", [lead]));
  await pool.query("delete from worker_jobs where queue='writing' and payload->>'lead'=$1", [String(lead)]);
  await pool.query("delete from contact_channels where opportunity=$1 and channel='Platform reply'", [lead]);
  const detail = async () =>
    (await (await call("leads/" + lead)).json()) as any;
  assert.equal((await detail()).contactable, false);
  assert.equal((await detail()).evidence.length, 3);
  assert.equal((await state()).today.discovered, before.today.discovered);
  await post("draft", { lead, channelId: 99, kind: "Short" }, 400);
  await post("stage", { id: lead, stage: "Contacted" }, 400);
  for (const contact of [nonce, "one@fixture.invalid,two@fixture.invalid", "bad..name@fixture.invalid"]) {
    await post("permission", {lead, type: "Email", contact, evidence: "SYNTHETIC invalid address"}, 400);
  }
  assert.equal((await detail()).contactable, false);
  await post("permission", {
    lead,
    type: "Email",
    contact: nonce + "@fixture.invalid",
    evidence: "Synthetic test only",
  });
  const l = await detail();
  assert.ok(l.contactable);
  const channelId = l.channels[0].id;
  const draft = await post("draft", { lead, channelId, kind: "Medium" });
  const original = (await detail()).drafts[0];
  assert.equal(original.provider, "rules");
  await post("decision", {
    draft: draft.id,
    decision: "Approved",
    body: original.body,
  });
  await post("contact", { id: draft.id, note: "Synthetic not sent" }, 400);
  await post("example", {
    draft: draft.id,
    quality: 5,
    approved: true,
    license: "Synthetic fixture",
    tone: "warm",
  });
  await post("dataset", { name: "SYNTHETIC " + nonce });
  const orig = globalThis.fetch;
  const providers = ["gemini", "groq", "openrouter"];
  process.env.CONFIRMED_FREE_PROVIDERS = providers.join(",");
  process.env.AI_FREE_ONLY = "true";
  for (const name of providers) {
    process.env[name.toUpperCase() + "_API_KEY"] = "fixture";
    process.env[name.toUpperCase() + "_MODEL"] =
      name === "gemini"
        ? "gemini-fixture"
        : name === "groq"
          ? "fixture"
          : "fixture:free";
  }
  const req = { lead, channelId, kind: "Short", requestId: randomUUID() };
  await pool.query("delete from quota_windows");
  const job = await post("queueDraft", req);
  await post("queueDraft", req);
  const seen: string[] = [];
  try {
    globalThis.fetch = async (url) => {
      seen.push(String(url));
      return new Response("", {
        status: 429,
        headers: { "Retry-After": "86400" },
      });
    };
    const started = performance.now();
    await execute();
    console.log(
      "Queued 429 fallback ms",
      Math.round(performance.now() - started),
    );
  } finally {
    globalThis.fetch = orig;
    process.env.CONFIRMED_FREE_PROVIDERS = "";
  }
  assert.equal(seen.length, 3);
  assert.equal(
    (await one(pool, "select state from worker_jobs where id=$1", [job.id]))
      .state,
    "done",
  );
  assert.equal((await detail()).drafts[0].provider, "rules");
  await post("revoke", { id: channelId });
  assert.equal((await detail()).contactable, false);
  await post("permission", {
    lead,
    type: "Email",
    contact: nonce + "@fixture.invalid",
    evidence: "Synthetic renewed",
  });
  await post("stage", { id: lead, stage: "Suppressed" });
  assert.equal((await detail()).contactable, false);
  await post(
    "permission",
    { lead, type: "Phone", contact: nonce, evidence: "test only" },
    400,
  );
  await post("delete", { id: lead });
  assert.equal((await call("leads/" + lead)).status, 400);
  await schedule();
  const row = await tx((d) => enqueue(d, "maintenance", {}, nonce, 50));
  await pool.query(
    "update worker_jobs set state='running',lease=now()-interval '10 seconds' where id=$1",
    [row.id],
  );
  await schedule();
  await execute();
  assert.equal(
    (await one(pool, "select state from worker_jobs where id=$1", [row.id]))
      .state,
    "done",
  );
  const p = await tx((d) =>
    enqueue(d, "discovery", { query: 999999 }, nonce + "-broken", 100, "rss"),
  );
  await execute();
  assert.equal(
    (await one(pool, "select state from worker_jobs where id=$1", [p.id]))
      .state,
    "dead",
  );
  assert.equal((await call("state")).status, 200);
  process.env.DISCOVERY_ENABLED = "true";
  process.env.ALLOWED_FEED_HOSTS = "example.org";
  process.env.RSS_URL = "https://example.org/feed";
  await post("source", {
    id: "rss",
    authorized: true,
    enabled: true,
    interval: 30,
  });
  const q = await one(
    pool,
    "update discovery_queries set enabled=true,next_run=now(),checkpoint=null where source='rss' returning id",
  );
  await pool.query(
    "update source_configs set last_poll=now()-interval '31 minutes',retry_after=null where source='rss'",
  );
  // SYNTHETIC single feed must not wait on the generic phrase default.
  await pool.query("update discovery_queries q set interval_min=360,next_run=f.last_poll+interval '6 hours' from source_configs f where q.source=f.source and q.id=$1", [q.id]);
  // Only the RSS GET is mocked. Do not schedule other providers (including POST APIs).
  const deferred = await pool.query("update sources set enabled=false where enabled and id<>'rss' returning id");
  try {
    await schedule();
  } finally {
    await pool.query("update sources set enabled=true where id=any($1::text[])", [deferred.rows.map(r => r.id)]);
  }
  assert.equal((await one(pool,"select q.next_run=f.last_poll+interval '30 minutes' ok from discovery_queries q join source_configs f using(source) where q.id=$1",[q.id])).ok,true);
  // Drain a bounded number of steps, including maintenance and RSS normalization.
  for (let i = 0; i < 12; i++)
    await execute(
      async () =>
        "<rss><channel><item><title>Looking for an English teacher for meetings</title><guid>" +
        nonce +
        "</guid></item></channel></rss>",
    );
  assert.equal(
    (
      await one(pool, "select checkpoint from discovery_queries where id=$1", [
        q.id,
      ])
    ).checkpoint,
    nonce,
  );
  assert.equal((await one(pool, "select count(*)::int n from staging")).n, 0);
  await post("source", {
    id: "rss",
    authorized: false,
    enabled: false,
    interval: 30,
  });
  process.env.DISCOVERY_ENABLED = "false";
  const long =
    "I need professional English training to lead international meetings and deliver workplace presentations for a global design team " +
    nonce;
  const originalImport = await post("import", {
    source: "manual",
    item: { synthetic: true, text: long, externalId: nonce },
  });
  const near = await post("import", {
    source: "owned",
    item: { synthetic: true, text: long.replace("lead", "host") },
  });
  assert.equal(near.id, originalImport.id);
  const repeated = await post("import", {
    source: "manual",
    item: { synthetic: true, text: "Updated description", externalId: nonce },
  });
  assert.equal(repeated.id, originalImport.id);
  await post("delete", { id: originalImport.id });
  await post(
    "import",
    {
      source: "csv",
      csv: "text,synthetic\nI need English classes,true\nI need English lessons,false",
    },
    400,
  );
  const start = performance.now();
  const synthetic = Array.from({ length: 50 }, () => ({
    text: "I need business English " + randomUUID(),
    synthetic: true,
  }));
  const out = await tx((d) => ingest(d, "csv", synthetic));
  console.log(
    JSON.stringify({
      sample: "SYNTHETIC",
      items: out.ids.length,
      ms: Math.round(performance.now() - start),
      rss: process.memoryUsage().rss,
    }),
  );
  await pool.query(
    "delete from duplicate_clusters where id in (select cluster from opportunities where id=any($1))",
    [out.ids],
  );
});
