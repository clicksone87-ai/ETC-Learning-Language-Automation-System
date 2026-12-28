import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { migrate, one, pool } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { reviewDestination } from "../src/contacts.ts";
import { recheckOpen } from "../src/recheck.ts";
import { classify } from "../src/intent.ts";

test("SYNTHETIC opted-out identity never authorizes a fresh reply URL or sibling channel", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  t.after(() => pool.end());
  await migrate();
  const d = await pool.connect();
  try {
    await d.query("begin");
    const tag = randomUUID().slice(0, 8);
    const address = tag + "@fixture.invalid";
    await d.query("insert into suppression_list values(contact_hash($1)) on conflict do nothing", [address]);
    const item = { synthetic: true, published: new Date().toISOString(),
      url: "https://reddit.com/r/EnglishLearning/comments/" + tag + "/synthetic",
      text: "SYNTHETIC I want to improve my spoken English. Can anyone recommend a teacher? Email me at " + address };
    const blocked = await ingest(d, "reddit", [item]);
    assert.equal(blocked.qualified, 0);
    assert.equal(await one(d, "select 1 from channels where opportunity=$1", [blocked.id]), undefined);
    assert.equal(await one(d, "select 1 from worker_jobs where queue='writing' and payload->>'lead'=$1", [String(blocked.id)]), undefined);
    const manual = await ingest(d, "manual", [{ ...item, url: "https://board.fixture.invalid/" + tag,
      text: "SYNTHETIC I need English tutoring for my job interview next week. " + tag }]);
    assert.equal(manual.qualified, 1);
    assert.equal(await one(d, "select 1 from channels where opportunity=$1", [manual.id]), undefined);
    // An obsolete positive is held for review while its evidence and any human decisions remain intact.
    const old = await ingest(d, "manual", [{ ...item, url: "https://board.fixture.invalid/obsolete/" + tag,
      text: "SYNTHETIC I need an English tutor for IELTS preparation. " + tag }]);
    assert.equal(old.qualified, 1);
    await d.query("update raw_events set body='SYNTHETIC Test results only. My IELTS score is 7.' where opportunity=any($1)", [[old.id,manual.id]]);
    await d.query("update opportunities set demand_confirmed_at=now() where id=$1", [manual.id]);
    const contact = await ingest(d, "google", [{ ...item,
      url: "https://facebook.com/groups/123/posts/998877",
      text: "SYNTHETIC I need an English tutor for business emails. WhatsApp +1 202 555 0191. " + tag }]);
    assert.ok(await one(d, "select 1 from channels where opportunity=$1 and allowed", [contact.id]));
    await d.query("update raw_events set body=$2 where opportunity=$1", [
      contact.id, "SYNTHETIC I need an English tutor for business emails. # Comments - WhatsApp +1 202 555 0191",
    ]);
    const preview = await recheckOpen(d, false, true);
    assert.ok(preview.contactReview > 0);
    assert.ok(preview.hold > 0);
    assert.ok((await one(d, "select qualified from leads where id=$1", [old.id])).qualified);
    await recheckOpen(d, true, true);
    assert.deepEqual(await one(d,"select qualified,stage from leads where id=$1",[old.id]), {qualified:false,stage:"Review"});
    assert.ok((await one(d, "select qualified from leads where id=$1", [manual.id])).qualified);
    assert.equal(await one(d, "select 1 from channels where opportunity=$1 and allowed", [contact.id]), undefined);
    const repeat = await recheckOpen(d, true, true);
    assert.equal(repeat.hold, 0);
    assert.equal(repeat.contactReview, 0);
    assert.ok("changed" in repeat);
    assert.equal(repeat.changed, 0);
  } finally { await d.query("rollback"); d.release(); }
});

test("SYNTHETIC a tutor contact block followed by a different learner is ambiguous", () => {
  const text = "Репетитор англійської мови онлайн. Телефон: +1 202 555 0111. Email: synthetic@fixture.invalid. Шукаю репетитора з англійської мови онлайн";
  assert.equal(classify({ text, synthetic: true }, false, 50, undefined, Date.now(), "google", true).qualified, false);
});

test("SYNTHETIC comments and detached search details cannot supply a learner or their contact", () => {
  const source = "google";
  const request = "I need English lessons for presenting at work.";
  const contact = "Email me at synthetic@fixture.invalid.";
  for (const body of [
    request + "\n# Comments\n - " + contact,
    request + " … WhatsApp +1 202 555 0191",
    request + " ... " + contact,
    request + " (GB) WhatsApp +44 20 7946 0111. (US) WhatsApp +1 202 555 0192",
  ]) assert.equal(reviewDestination({source, body}), false, body);
  for (const body of [request + " " + contact, "English classes ... " + request + " " + contact,
    request + " WhatsApp +1 202 555 0192. " + contact])
    assert.ok(reviewDestination({source, body}), body);
  for (const text of ["Community news # Comments - " + request, "Participa por WhatsApp … Angol tanárt keresek"])
    assert.equal(classify({ text, synthetic: true }, false, 50, undefined, Date.now(), source, true).qualified, false);
});
