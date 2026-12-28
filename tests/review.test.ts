// SYNTHETIC posts only. No request leaves the process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "../src/intent.ts";
import { decodePicks, reread, reviewable, secondOpinion } from "../src/review.ts";
import { parseReply } from "../src/writer.ts";
import { migrate, one, pool } from "../src/db.ts";

const NOW = Date.UTC(2026, 11, 24, 12);
const post = (text: string) => ({ text, synthetic: true, url: "https://example.org/synthetic",
  published: new Date(NOW - 3_600_000).toISOString() });
const label = (text: string, reviewed = false) => classify(post(text), false, 50, undefined, NOW, "duckduckgo", reviewed);

test("SYNTHETIC a second review lifts plain rejections and never sellers", () => {
  const parent = "SYNTHETIC Buongiorno cerco per ragazzo di 3 superiore lezioni anche online di inglese. Grazie";
  assert.equal(label(parent).demand, false);
  assert.equal(reviewable(parent, label(parent)), true);
  const lifted = label(parent, true);
  assert.equal(lifted.qualified, true);
  assert.equal(lifted.service, "general");
  assert.ok(lifted.reasons.includes("Request confirmed on second review"));
  // A rule match keeps its own reasons.
  const asked = "SYNTHETIC I need an English tutor for IELTS speaking practice";
  assert.equal(label(asked).demand, true);
  assert.ok(!label(asked, true).reasons.includes("Request confirmed on second review"));
  // A model that finds no learner behind a rule match drops it, and that reason is never lifted again.
  const dropped = classify(post(asked), false, 50, undefined, NOW, "duckduckgo", false, true);
  assert.equal(dropped.qualified, false);
  assert.deepEqual(dropped.reasons, ["Not a learner request on second review"]);
  assert.equal(reviewable(asked, dropped), false);
  // Seller rules and the publication window still bind after a second review.
  const seller = "SYNTHETIC I offer English lessons, contact me for rates";
  assert.equal(reviewable(seller, label(seller)), false);
  assert.equal(label(seller, true).demand, false);
  const stale = classify({ ...post(parent), published: new Date(NOW - 90 * 86_400_000).toISOString() },
    false, 50, undefined, NOW, "duckduckgo", true);
  assert.equal(stale.demand, false);
  // Posts that never mention English are not sent.
  const plumber = "SYNTHETIC cerco un idraulico a Milano per domani";
  assert.equal(reviewable(plumber, label(plumber)), false);
  // English named in the added languages, such as Swahili or Hebrew, is sent too.
  for (const text of ["SYNTHETIC Kiingereza changu ni dhaifu sana", "SYNTHETIC האנגלית שלי חלשה מאוד"])
    assert.equal(reviewable(text, label(text)), true, text);
});

test("SYNTHETIC model picks must be distinct indices of the batch", () => {
  assert.deepEqual(decodePicks({ picks: [0, 2] }, 3), [0, 2]);
  assert.deepEqual(decodePicks({ picks: [] }, 3), []);
  for (const bad of [null, "0", {}, { picks: [3] }, { picks: [-1] }, { picks: [0, 0] }, { picks: ["0"] },
    { picks: [0.5] }, { picks: {} }, { picks: [0], note: "SYNTHETIC" }]) assert.equal(decodePicks(bad, 3), undefined);
});

test("SYNTHETIC replies wrapped in prose or a code fence still parse", () => {
  assert.deepEqual(parseReply('{"picks":[1]}'), { picks: [1] });
  assert.deepEqual(parseReply('Here you go:\n```json\n{"picks": [0, 2]}\n```'), { picks: [0, 2] });
  assert.deepEqual(parseReply("[1,2]"), [1, 2]);
  assert.throws(() => parseReply("SYNTHETIC no object"));
});

test("SYNTHETIC second opinion batches posts, hides contacts and keeps rules on failure", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  t.after(() => pool.end());
  Object.assign(process.env, { GEMINI_API_KEY: "synthetic", GEMINI_MODEL: "gemini-synthetic-review",
    AI_FREE_ONLY: "true", CONFIRMED_FREE_PROVIDERS: "gemini", AI_LIMIT_MODE: "provider", AI_PROVIDER_PRIORITY: "gemini" });
  await pool.query("delete from quota_windows where provider='gemini'");
  const texts = Array.from({ length: 14 }, (_, i) =>
    "SYNTHETIC post " + i + " about English. Write to synthetic" + i + "@example.org or +1 555 010 0199 or https://example.org/x");
  const prompts: string[] = [];
  let reply: unknown = { picks: [1] };
  const send: typeof fetch = async (_url, init) => {
    const payload = JSON.parse(String(init?.body));
    const instruction = payload.systemInstruction.parts[0].text;
    assert.doesNotMatch(instruction, /SYNTHETIC/);
    const data = payload.contents[0].parts[0].text;
    assert.ok(Array.isArray(JSON.parse(data)));
    prompts.push(instruction + "\n" + data);
    // A list answers successive calls in order.
    const answer = Array.isArray(reply) ? reply.shift() : reply;
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }],
      usageMetadata: { totalTokenCount: 50 } });
  };
  delete process.env.AI_SECOND_OPINION;
  assert.equal((await secondOpinion(pool, texts, send)).picked.size, 0);
  assert.equal(prompts.length, 0);
  process.env.AI_SECOND_OPINION = "true";
  try {
    // Twelve posts a request; each pick maps back to its place in the full list.
    const both = await secondOpinion(pool, texts, send);
    assert.deepEqual([...both.picked], [1, 13]);
    assert.equal(both.read.size, 14);
    assert.equal(prompts.length, 2);
    for (const p of prompts) assert.doesNotMatch(p, /@|https?:|555/);
    assert.match(prompts[1], /Post count: 2\./);
    // Quizzes, how-to pages and admissions posts were lifted as learners before the prompt named them.
    for (const kind of [/how-to pages even when their title is a question/, /quizzes or exercises put to readers/, /admissions, scholarships, visas or study abroad/])
      assert.match(prompts[0], kind);
    assert.equal((await one(pool, "select count(*)::int n from ai_usage where model='gemini-synthetic-review' and status='ok'")).n, 2);
    // An out-of-range pick is invalid output: nothing is lifted and the provider rests before the next batch.
    reply = { picks: [12] };
    const bad = await secondOpinion(pool, texts.slice(0, 12), send);
    assert.equal(bad.picked.size + bad.read.size, 0);
    assert.equal(prompts.length, 3);
    assert.equal((await secondOpinion(pool, texts.slice(0, 12), send)).read.size, 0);
    assert.equal(prompts.length, 3);
    await pool.query("delete from quota_windows where provider='gemini'");
    // A long post keeps its opening and its closing ask, short enough for the provider timeout.
    reply = { picks: [] };
    await secondOpinion(pool, ["SYNTHETIC opening about English " + "filler ".repeat(300) + "please recommend an English tutor"], send);
    const [long] = JSON.parse(prompts[3].slice(prompts[3].indexOf("\n") + 1));
    assert.ok(long.text.length <= 603 && long.text.startsWith("SYNTHETIC opening"));
    assert.ok(long.text.endsWith("please recommend an English tutor"));
    // Qualified posts it read and did not pick are dropped; rejections it picked are lifted.
    const mixed = ["SYNTHETIC I need an English tutor for IELTS speaking practice",
      "SYNTHETIC I am looking for an English teacher for my business meetings",
      "SYNTHETIC Buongiorno cerco per ragazzo di 3 superiore lezioni anche online di inglese. Grazie",
      "SYNTHETIC cerco un idraulico a Milano per domani"];
    const labels = mixed.map((x) => label(x));
    assert.deepEqual(labels.map((l) => l.qualified), [true, true, false, false]);
    // The second reading sees the dropped post first, then the lifted one.
    reply = [{ picks: [0, 2] }, { picks: [1] }];
    assert.deepEqual(await reread(pool, mixed, labels, send), { veto: [1], lift: [2] });
    assert.match(prompts[4], /Post count: 3\./);
    assert.match(prompts[5], /Post count: 2\./);
    // A second reading that picks the dropped post keeps it, and one that skips the lifted post leaves it rejected.
    reply = [{ picks: [0, 2] }, { picks: [0] }];
    assert.deepEqual(await reread(pool, mixed, labels, send), { veto: [], lift: [] });
    // An unread batch keeps every rule decision.
    reply = { picks: [3] };
    assert.deepEqual(await reread(pool, mixed, labels, send), { veto: [], lift: [] });
  } finally {
    delete process.env.AI_SECOND_OPINION;
    await pool.query("delete from quota_windows where provider='gemini'");
  }
});
