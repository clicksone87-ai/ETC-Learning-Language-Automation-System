import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { migrate, one, pool, rows, tx } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { app } from "../src/server.ts";
import { execute } from "../src/worker.ts";

test("SYNTHETIC eligibility from ingestion through review", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  process.env.DISCOVERY_ENABLED = "false";
  process.env.CONFIRMED_FREE_PROVIDERS = "";
  process.env.LOCAL_MODEL_ENABLED = "false";
  delete process.env.GMAIL_APP_PASSWORD;
  await migrate();
  const server = app().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    await pool.end();
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api/";
  async function call(path: string, body?: object, expected = 200) {
    const response = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-ETC": "1" },
      body: body && JSON.stringify(body),
    });
    const value: any = await response.json();
    assert.equal(response.status, expected, path + " " + (value.error ?? ""));
    return value;
  }

  await t.test("SQL cutoffs are inclusive and future dates fail closed", async () => {
    for (const url of ["https://fed.fixture.invalid/@sample/123", "https://fed.fixture.invalid/users/sample/statuses/456?ref=demo"]) {
      const result = await one(pool, `select
        evidence_fresh('forum',$1,now()-interval '168 hours',now(),now()) as exact,
        evidence_fresh('rss',$1,now()-interval '168 hours 1 ms',now(),now()) as stale,
        evidence_fresh('search',$1,null,now(),now()) as undated`,[url]);
      assert.deepEqual(result,{exact:true,stale:false,undated:true}); // past-week search
    }
    const checks = await rows(pool, `
      with clock as (select '2026-12-17 12:00+05'::timestamptz as instant),
      cases(src, age, undated) as (values
        ('ighashtags', interval '168 hours', false),
        ('fbsearch', interval '168 hours', false),
        ('rss', interval '336 hours', false),
        ('exa', interval '336 hours', false),
        ('manual', interval '336 hours', true))
      select src, undated,
        evidence_fresh(src,instant-age,instant,instant) as exact,
        evidence_fresh(src,instant-age+interval '1 ms',instant,instant) as inside,
        evidence_fresh(src,instant-age-interval '1 ms',instant,instant) as expired,
        evidence_fresh(src,instant+interval '1 ms',instant,instant) as future,
        evidence_fresh(src,null,instant-age,instant) as missing,
        evidence_fresh(src,null,instant-age-interval '1 ms',instant) as old_missing
      from clock cross join cases`);
    const bounded = await one(pool, `select
      evidence_fresh('google',null,now()-interval '168 hours',now()) exact,
      evidence_fresh('google',null,now()-interval '168 hours 1 ms',now()) stale,
      evidence_fresh('manual','https://x.com/test',null,now(),now()) undated,
      evidence_fresh('csv','https://m.facebook.com/test',now()-interval '169 hours',now(),now()) social,
      evidence_fresh('rss','https://example.org/test',now()-interval '335 hours',now(),now()) web`);
    assert.deepEqual(bounded,{exact:true,stale:false,undated:false,social:false,web:true});
    for (const r of checks) {
      assert.deepEqual(
        [r.exact, r.inside, r.expired, r.future, r.missing, r.old_missing],
        [true, true, false, false, r.undated, false],
        r.src,
      );
    }
  });

  for (const scenario of ["approved", "expired", "revoked", "removed"]) {
    await t.test("one draft for simultaneous imports, then " + scenario, async () => {
      const externalId = randomUUID();
      const item = {
        synthetic: true,
        externalId,
        text: "SYNTHETIC. I need an English teacher for my job interview. Email me at " +
          externalId + "@fixture.invalid",
        published: new Date(Date.now() - 3600000).toISOString(),
      };
      // Separate transactions exercise the ingest lock, outside the API action lock.
      const submit = (published = item.published) =>
        tx((d) => ingest(d, "ighashtags", [{ ...item, published }]));
      const [a, b] = await Promise.all([submit(), submit()]);
      assert.equal(a.id, b.id);
      assert.equal(a.duplicates + b.duplicates, 1);
      assert.equal(a.qualified + b.qualified, 1);
      const lead = a.id;
      const detail = () => call("leads/" + lead);
      const active = () => call("list?tab=email&q=" + externalId);
      const initial = await detail();
      assert.equal(initial.evidence.length, 2);
      assert.equal(initial.channels.length, 1);
      assert.equal(initial.channels[0].channel, "Email");
      const channelId = initial.channels[0].id;
      // Claim only this fixture's writing job ahead of unrelated queued fixtures.
      const jobs = await pool.query(
        `update worker_jobs set priority=10000 where queue='writing' and state='ready'
          and payload->>'lead'=$1 returning id`,
        [String(lead)],
      );
      assert.equal(jobs.rowCount, 1);
      assert.equal(await execute(), true);
      const draftRows = (await detail()).drafts;
      assert.equal(draftRows.length, 1);
      assert.equal(draftRows[0].provider, "rules");
      const draft = draftRows[0].id;
      const decision = { action: "decision", draft, decision: "Approved", body: "SYNTHETIC local correction" };
      const listed = await active();
      assert.equal(listed.length, 1);
      assert.equal(listed[0].channels[0].link, null);

      const confirm = { action: "confirmDemand", id: lead };
      assert.equal(listed[0].demand_confirmed_at, null);
      if (scenario === "approved") {
        // Even a configured mailbox must never receive a synthetic draft.
        process.env.GMAIL_USER = "synthetic@fixture.invalid";
        process.env.GMAIL_APP_PASSWORD = "synthetic-only";
        try {
          await call("action", decision);
          await call("action", decision, 400);
          await call("action", { action: "gmailRetry", id: draft }, 400);
          await call("action", { action: "gmailSent", id: draft }, 400);
        } finally {
          delete process.env.GMAIL_APP_PASSWORD;
          delete process.env.GMAIL_USER;
        }
        await call("action", confirm);
        const confirmed = (await active())[0];
        assert.ok(confirmed.demand_confirmed_at);
        assert.equal((await detail()).demand_confirmed_at, confirmed.demand_confirmed_at);
        assert.ok((await call("action", confirm)).unchanged);
        assert.equal((await active())[0].demand_confirmed_at, confirmed.demand_confirmed_at);
        assert.equal((await detail()).stage, "Approved");
        assert.equal((await call("dash")).totals.confirmed, 0, "SYNTHETIC confirmations stay out of real totals");
        const channel = confirmed.channels[0];
        assert.equal(channel.draft.correction, decision.body);
        assert.equal(channel.draft.gmail, null);
        assert.equal(channel.link, null);
        assert.equal(
          (await one(pool, "select count(*)::int n from communication_reviews where draft=$1", [draft])).n,
          1,
        );
      } else {
        if (scenario === "expired") {
          // Only the original ages out. The second event is still fresh.
          await pool.query(
            "update raw_events set published=now()-interval '169 hours' where id=$1",
            [initial.evidence[0].id],
          );
          const replay = await submit(new Date().toISOString());
          assert.equal(replay.id, lead);
          assert.equal(replay.duplicates, 1);
          assert.equal(replay.qualified, 0);
          const history = await detail();
          assert.equal(history.qualified, false);
          assert.equal(history.evidence.length, 3);
          assert.equal((await call("list?tab=leads&q=" + externalId)).length, 0);
          await call("action", { action: "review", lead, qualified: true, service: initial.service }, 400);
        } else if (scenario === "revoked") {
          await call("action", { action: "revoke", id: channelId });
          assert.equal((await detail()).qualified, true);
        } else {
          await call("action", { action: "remove", id: lead });
          await call("action", { action: "contacted", id: lead, on: true }, 400);
        }
        if (scenario !== "revoked") await call("action", confirm, 400);
        assert.equal((await active()).length, 0);
        assert.equal((await detail()).contactable, false);
        const request = { lead, channelId, kind: "Medium" };
        await call("action", { action: "draft", ...request }, 400);
        await call("action", { action: "queueDraft", ...request, requestId: randomUUID() }, 400);
        await call("action", decision, 400);
        assert.equal((await detail()).drafts.length, 1);
      }
      const counts = await one(pool, `select
        count(*) filter(where queue='writing' and payload->>'lead'=$1)::int writing,
        count(*) filter(where queue='gmail' and payload->>'draft'=$2)::int gmail
        from worker_jobs`, [String(lead), String(draft)]);
      assert.deepEqual(counts, { writing: 1, gmail: 0 });
    });
  }
});
