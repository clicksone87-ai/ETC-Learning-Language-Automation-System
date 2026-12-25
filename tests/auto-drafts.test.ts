import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, test } from "node:test";
import { migrate, one, pool, tx } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { approvedDraft, generate } from "../src/workflow.ts";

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
    assert.equal(await approvedDraft(d, draft.id), undefined); // synthetic drafts never reach a mailbox
    // Rolled back below: only email reaches Gmail. A real lead's post reply is copied from the dashboard.
    await d.query("update opportunities set synthetic=false where id=$1", [lead]);
    assert.equal(await approvedDraft(d, draft.id), undefined);
    const address = randomUUID().slice(0, 8) + "@fixture.invalid";
    const mail = await ingest(d, "manual", [post("I need an English teacher for my job interview. Email me at " + address)]);
    const email = await one(d, "select id from channels where opportunity=$1 and allowed and channel='Email'", [mail.id]);
    const letter = await generate(d, { lead: mail.id, channelId: email.id, kind: "Medium" });
    await d.query("update opportunities set synthetic=false where id=$1", [mail.id]);
    assert.equal((await approvedDraft(d, letter.id))?.to, address);

    // The same request on an article or listing a search engine returned has no post to answer.
    const page = await ingest(d, "serpapi", [{ ...post("I need an English teacher for my job interview " + randomUUID().slice(0, 8)),
      url: "https://example.org/blog/" + randomUUID().slice(0, 8) }]);
    assert.equal(page.qualified, 1);
    assert.equal(await one(d, "select 1 from channels where opportunity=$1 and channel='Platform reply'", [page.id]), undefined);

    const chat = await ingest(d, "manual", [post("I want to start English speaking practice with a teacher. WhatsApp +52 55 1234 5678")]);
    const whatsapp = await one(d, "select id from channels where opportunity=$1 and allowed and channel='WhatsApp'", [chat.id]);
    assert.equal(await one(d, "select 1 from channels where opportunity=$1 and channel='Platform reply'", [chat.id]), undefined);
    const message = await generate(d, { lead: chat.id, channelId: whatsapp.id, kind: "Short" });
    await d.query("update opportunities set synthetic=false where id=$1", [chat.id]);
    assert.equal(await approvedDraft(d, message.id), undefined);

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

test("SYNTHETIC an advert the AI writer flags is archived and a post no model has read waits for one", async () => {
  await migrate();
  const original = globalThis.fetch, env = { ...process.env };
  Object.assign(process.env, { AI_FREE_ONLY: "true", CONFIRMED_FREE_PROVIDERS: "mistral", AI_PROVIDER_PRIORITY: "mistral,rules",
    AI_LIMIT_MODE: "provider", MISTRAL_API_KEY: "synthetic", MISTRAL_MODEL: "synthetic-" + randomUUID() });
  globalThis.fetch = async () => Response.json({ choices: [{ message: { content: '{"learner":false,"subject":"","body":""}' } }] });
  const learner = (d: Parameters<typeof generate>[0]) => ingest(d, "manual", [{ synthetic: true, published: new Date().toISOString(),
    text: "SYNTHETIC. I want to improve my spoken English. Can anyone help me? Email me at " + randomUUID() + "@fixture.invalid" }]);
  try {
    // The reservation test leaves this provider cooling down. The ledger writes its window outside the test transaction.
    await pool.query("delete from quota_windows where provider='mistral'");
    await assert.rejects(tx(async (d) => {
      const { id: lead } = await learner(d);
      const channel = await one(d, "select id from channels where opportunity=$1 and allowed and channel='Email'", [lead]);
      assert.equal(await generate(d, { lead, channelId: channel.id, kind: "Medium" }), undefined);
      assert.deepEqual(await one(d, "select qualified,stage from opportunities where id=$1", [lead]), { qualified: false, stage: "Archived" });
      assert.equal(await one(d, "select 1 from communication_drafts where opportunity=$1", [lead]), undefined);
      assert.ok(await one(d, "select 1 from audit_logs where action='Not a learner request when drafting' and ref=$1", [String(lead)]));
      // While every model rests, the post waits instead of getting template copy. Past the wait it gets the template.
      await d.query("insert into quota_windows(provider,until_at) values('mistral',now()+interval '1 hour') on conflict(provider) do update set until_at=excluded.until_at");
      const next = await learner(d);
      const other = await one(d, "select id from channels where opportunity=$1 and allowed and channel='Email'", [next.id]);
      await assert.rejects(generate(d, { lead: next.id, channelId: other.id, kind: "Medium" }, true), /AI writer busy/);
      const draft = await generate(d, { lead: next.id, channelId: other.id, kind: "Medium" });
      assert.equal((await one(d, "select provider from communication_drafts where id=$1", [draft!.id])).provider, "rules");
      throw Error("SYNTHETIC rollback");
    }), /SYNTHETIC rollback/);
  } finally {
    globalThis.fetch = original;
    process.env = env;
  }
});

test("SYNTHETIC a request found again under another link is not drafted twice", async () => {
  await migrate();
  const post = (text: string) => ({
    synthetic: true,
    published: new Date().toISOString(),
    url: "https://reddit.com/r/IELTS/comments/" + randomUUID().slice(0, 8) + "/synthetic_request",
    text: "SYNTHETIC. " + text,
  });
  const ask = "I am preparing for the IELTS general training test for a working holiday visa and I need a teacher";
  await assert.rejects(tx(async (d) => {
    const first = await ingest(d, "serpapi", [post(ask)]);
    // A search snippet glued the same request onto someone else's post.
    const again = await ingest(d, "duckduckgo", [post("Lost a blue umbrella at the market yesterday ... " + ask)]);
    const reply = (lead: number) => one(d, "select id from channels where opportunity=$1 and channel='Platform reply'", [lead]);
    const [a, b] = [await reply(first.id), await reply(again.id)];
    assert.ok(a && b && first.id !== again.id);
    assert.ok((await generate(d, { lead: first.id, channelId: a.id, kind: "Short" }))?.id);
    assert.equal(await generate(d, { lead: again.id, channelId: b.id, kind: "Short" }), undefined);
    assert.equal((await one(d, "select stage from opportunities where id=$1", [again.id])).stage, "Archived");
    assert.ok(await one(d, "select 1 from audit_logs where action='Same request as an earlier lead' and ref=$1", [String(again.id)]));
    throw Error("SYNTHETIC rollback");
  }), /SYNTHETIC rollback/);
});
