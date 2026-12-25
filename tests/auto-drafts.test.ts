import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { migrate, one, pool, tx } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { generate } from "../src/workflow.ts";

after(() => pool.end());
Object.assign(process.env, {
  DISCOVERY_ENABLED: "false",
  LOCAL_MODEL_ENABLED: "false",
  AI_PROVIDER_PRIORITY: "rules",
  AUTO_APPROVE_DRAFTS: "true",
});

test("SYNTHETIC learner email is drafted and approved without a reviewer", async () => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  const tag = randomUUID();
  await assert.rejects(tx(async (d) => {
    const { id: lead } = await ingest(d, "manual", [{
      synthetic: true,
      published: new Date().toISOString(),
      text: "SYNTHETIC. I want to improve my spoken English. Can anyone help me? Email me at " + tag + "@fixture.invalid",
    }]);
    const o = await one(d, "select service,qualified from opportunities where id=$1", [lead]);
    assert.deepEqual(o, { service: "general", qualified: true });
    const channel = await one(d, "select id from channels where opportunity=$1 and allowed and channel='Email'", [lead]);
    assert.ok(await one(d, "select 1 from worker_jobs where queue='writing' and key=$1", ["auto:" + channel.id]));
    assert.equal(await one(d, "select 1 from channels where opportunity=$1 and channel='Platform reply'", [lead]), undefined);
    const draft = await generate(d, { lead, channelId: channel.id, kind: "Medium" });
    const saved = await one(d, "select status,gmail_state from communication_drafts where id=$1", [draft.id]);
    assert.equal(saved.status, "Approved");
    assert.equal(saved.gmail_state, null); // synthetic drafts never reach a mailbox
    throw Error("SYNTHETIC rollback");
  }), /SYNTHETIC rollback/);
});

test("SYNTHETIC learner with no posted contact gets a reply on the post unless it declines or is suppressed", async () => {
  await migrate();
  const post = (text: string) => ({
    synthetic: true,
    published: new Date().toISOString(),
    url: "https://reddit.com/r/EnglishLearning/comments/" + randomUUID().slice(0, 8) + "/synthetic_request",
    text: "SYNTHETIC. " + text,
  });
  await assert.rejects(tx(async (d) => {
    const item = post("I want to improve my spoken English. Can anyone recommend a teacher?");
    const { id: lead } = await ingest(d, "manual", [item]);
    const reply = await one(d, "select id,contact_ref,allowed from channels where opportunity=$1 and channel='Platform reply'", [lead]);
    assert.deepEqual([reply.contact_ref, reply.allowed], [item.url, true]);
    assert.ok(await one(d, "select 1 from worker_jobs where queue='writing' and key=$1", ["post:" + reply.id]));
    const draft = await generate(d, { lead, channelId: reply.id, kind: "Short" });
    assert.equal((await one(d, "select status from communication_drafts where id=$1", [draft.id])).status, "Approved");

    const declined = await ingest(d, "manual", [post("I need help with English pronunciation, any teacher? Please do not message me, just comment.")]);
    assert.equal(await one(d, "select 1 from contact_channels where opportunity=$1", [declined.id]), undefined);

    const withdrawn = post("Looking for an English tutor to practice speaking before my exams next month.");
    await d.query("insert into suppression_list(fingerprint) values(contact_hash($1))", [withdrawn.url]);
    const suppressed = await ingest(d, "manual", [withdrawn]);
    assert.equal(await one(d, "select 1 from contact_channels where opportunity=$1", [suppressed.id]), undefined);

    const forum = await ingest(d, "forum", [post("I want to learn English grammar from scratch, any course suggestions for beginners?")]);
    assert.equal(await one(d, "select 1 from contact_channels where opportunity=$1", [forum.id]), undefined);
    throw Error("SYNTHETIC rollback");
  }), /SYNTHETIC rollback/);
});
