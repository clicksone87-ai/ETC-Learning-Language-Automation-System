import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { migrate, one, pool, tx } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { generate } from "../src/workflow.ts";

test("SYNTHETIC learner email is drafted and approved without a reviewer", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  t.after(() => pool.end());
  Object.assign(process.env, {
    DISCOVERY_ENABLED: "false",
    LOCAL_MODEL_ENABLED: "false",
    AI_PROVIDER_PRIORITY: "rules",
    AUTO_APPROVE_DRAFTS: "true",
  });
  await migrate();
  const tag = randomUUID();
  await assert.rejects(tx(async (d) => {
    const { id: lead } = await ingest(d, "manual", [{
      synthetic: true,
      published: new Date().toISOString(),
      text: "SYNTHETIC. I want to improve my spoken English. Can anyone help me? Email me at " + tag + "@fixture.invalid",
    }]);
    const o = await one(d, "select service,qualified from opportunities where id=$1", [lead]);
    assert.deepEqual(o, { service: "professional", qualified: true });
    const channel = await one(d, "select id from channels where opportunity=$1 and allowed and channel='Email'", [lead]);
    assert.ok(await one(d, "select 1 from worker_jobs where queue='writing' and key=$1", ["auto:" + channel.id]));
    const draft = await generate(d, { lead, channelId: channel.id, kind: "Medium" });
    const saved = await one(d, "select status,gmail_state from communication_drafts where id=$1", [draft.id]);
    assert.equal(saved.status, "Approved");
    assert.equal(saved.gmail_state, null); // synthetic drafts never reach a mailbox
    throw Error("SYNTHETIC rollback");
  }), /SYNTHETIC rollback/);
});
