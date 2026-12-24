import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { migrate, one, pool } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { action, generate } from "../src/workflow.ts";
import { reviewDestination } from "../src/contacts.ts";

test("SYNTHETIC review checks the original request even with a legacy service label", () => {
  const legacy = { source: "fbgroups", need: "Lessons" };
  for (const body of [
    "I need an English tutor for my niece.",
    "I need an English teacher for my daughter. Email her at synthetic@fixture.invalid",
    "I am 15 and want an English tutor.",
  ]) assert.equal(reviewDestination({ ...legacy, body }), false);
  assert.equal(reviewDestination({ ...legacy, body: "My daughter needs an English teacher. Please contact me." }), true);
  assert.equal(reviewDestination({ ...legacy, body: "I am 30 and need an English tutor for work." }), true);
});

test("SYNTHETIC request identity, contact ownership, opt-outs and procurement deadlines", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  t.after(() => pool.end());
  Object.assign(process.env, {
    DISCOVERY_ENABLED: "false", LOCAL_MODEL_ENABLED: "false",
    AI_PROVIDER_PRIORITY: "rules", AUTO_APPROVE_DRAFTS: "false",
  });
  await migrate();
  const d = await pool.connect();
  try {
    await d.query("begin");
    const tag = randomUUID(), email = tag + "@fixture.invalid";
    const base = { synthetic: true, published: new Date(Date.now() - 3600000).toISOString() };
    const group = "synthetic" + tag.slice(0, 8);
    const path = "/groups/" + group + "/posts/7771234";
    const first = await ingest(d, "fbgroups", [{ ...base, text: "SYNTHETIC Looking for an English tutor " + tag,
      url: "https://www.facebook.com" + path }]);
    await d.query("update raw_events set url=$2 where opportunity=$1",
      [first.id, "https://web.facebook.com" + path.replace("/posts/", "/permalink/") + "?ref=bookmarks"]);
    const alternate = "https://m.facebook.com" + path;
    const again = await ingest(d, "google", [{ ...base, text: "SYNTHETIC English classes wanted " + tag,
      url: alternate + "?utm_source=test" }]);
    assert.equal(again.duplicates, 1);
    assert.equal(again.id, first.id);
    const separate = await ingest(d, "google", [
      { ...base, text: "SYNTHETIC Advice about a test " + tag, url: alternate + "?comment_id=432" },
      { ...base, text: "SYNTHETIC Coaching local teams " + tag, url: alternate.replace(group, group + "2") },
    ]);
    assert.equal(separate.duplicates, 0);
    const shared = alternate.replace("7771234", "7774321");
    const replies = await ingest(d, "facebook", [
      { ...base, text: "SYNTHETIC learning grammar " + tag, url: shared, externalId: tag + "1" },
      { ...base, text: "SYNTHETIC seeking coaching " + tag, url: shared, externalId: tag + "2" },
    ]);
    assert.equal(replies.duplicates, 0);

    const body = "SYNTHETIC I want to improve my spoken English. Please email me at " + email;
    for (const host of ["forum.wordreference.com", "ell.stackexchange.com", "ted.europa.eu"]) {
      const url = "https://" + host + "/questions/123";
      assert.equal(reviewDestination({source: "google", body, url}), false);
      await assert.rejects(ingest(d, "google", [{ ...base, text: body, url }]), /dedicated source/);
    }
    for (const text of ["I am 15 years old. I need an English tutor. Email me at ",
      "I need English lessons for my daughter. Email her at "]) {
      const row = await ingest(d, "manual", [{ ...base, text: "SYNTHETIC " + text + email }]);
      assert.equal(row.qualified, 1);
      assert.ok(!await one(d, "select 1 from channels where opportunity=$1", [row.id]));
      await assert.rejects(action(d, { action: "addContact", lead: row.id, type: "Email",
        contact: email, evidence: "SYNTHETIC claimed consent" }), /Contact unavailable/);
    }
    const parent = await ingest(d, "manual", [{ ...base, text:
      "SYNTHETIC My 7-year-old son needs an English tutor. Email me at " + email }]);
    assert.equal(parent.qualified, 1);
    assert.ok(await one(d, "select 1 from channels where opportunity=$1 and needs_permission and not allowed", [parent.id]));

    const tender = { ...base, text: "SYNTHETIC Delivery of English language training for staff. Helpdesk: info@fixture.invalid " + tag,
      buyerEmail: email, url: "https://ted.europa.eu/en/notice/-/detail/12345-2026" };
    await assert.rejects(ingest(d, "tenders", [tender]), /Publication time/);
    const { id: lead, qualified } = await ingest(d, "tenders", [{ ...tender, replyUntil: new Date(Date.now() + 3600000).toISOString() }]);
    assert.equal(qualified, 1);
    const ch = await one(d, "select * from channels where opportunity=$1", [lead]);
    assert.equal(ch.contact_ref, email);
    assert.equal(ch.allowed, false);
    await action(d, { action: "permission", lead, type: "Email", expectedChannel: ch.id, contact: email,
      evidence: "SYNTHETIC procurement office invites direct requests" });
    const draft = await generate(d, { lead, channelId: ch.id, kind: "Medium" });
    await d.query("update raw_events set reply_until=now()-interval '1 second' where opportunity=$1", [lead]);
    assert.deepEqual(await one(d, "select qualified,contactable from leads where id=$1", [lead]),
      { qualified: false, contactable: false });
    await assert.rejects(action(d, {action: "decision", draft: draft.id, decision: "Approved",
      body: "SYNTHETIC late response" }), /Permission, service or draft changed/);

    const writer = await ingest(d, "manual", [{ ...base, text: body }]);
    const channel = await one(d, "select id from channels where opportunity=$1 and allowed", [writer.id]);
    await d.query(`create function pg_temp.withdraw() returns trigger language plpgsql as $$
      begin update contact_permissions set status='Revoked' where channel_id=NEW.channel_id; return NEW; end $$;
      create trigger synthetic_withdraw after insert on communication_drafts for each row execute function pg_temp.withdraw()`);
    process.env.AUTO_APPROVE_DRAFTS = "true";
    await assert.rejects(generate(d, {lead: writer.id, channelId: channel.id, kind: "Medium"}),
      /Permission, service or draft changed/);
  } finally {
    await d.query("rollback");
    d.release();
  }
});
