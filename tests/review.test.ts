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
});

test("SYNTHETIC model picks must be distinct indices of the batch", () => {
  assert.deepEqual(decodePicks({ picks: [0, 2] }, 3), [0, 2]);
  assert.deepEqual(decodePicks({ picks: [] }, 3), []);
  for (const bad of [null, "0", {}, { picks: [3] }, { picks: [-1] }, { picks: [0, 0] }, { picks: ["0"] },
    { picks: [0.5] }, { picks: {} }, { picks: [0], note: "SYNTHETIC" }]) assert.equal(decodePicks(bad, 3), undefined);
});

test("SYNTHETIC second opinion batches posts, hides contacts and keeps rules on failure", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  t.after(() => pool.end());
  Object.assign(process.env, { GEMINI_API_KEY: "synthetic", GEMINI_MODEL: "gemini-synthetic-review",
test("SYNTHETIC replies wrapped in prose or a code fence still parse", () => {
  assert.deepEqual(parseReply('{"picks":[1]}'), { picks: [1] });
  assert.deepEqual(parseReply('Here you go:\n```json\n{"picks": [0, 2]}\n```'), { picks: [0, 2] });
  assert.deepEqual(parseReply("[1,2]"), [1, 2]);
  assert.throws(() => parseReply("SYNTHETIC no object"));
});

    AI_FREE_ONLY: "true", CONFIRMED_FREE_PROVIDERS: "gemini", AI_LIMIT_MODE: "provider", AI_PROVIDER_PRIORITY: "gemini" });
  await pool.query("delete from quota_windows where provider='gemini'");
  const texts = Array.from({ length: 14 }, (_, i) =>
    "SYNTHETIC post " + i + " about English. Write to synthetic" + i + "@example.org or +1 555 010 0199 or https://example.org/x");
  const prompts: string[] = [];
  let reply: unknown = { picks: [1] };
  const send: typeof fetch = async (_url, init) => {
    prompts.push(JSON.parse(String(init?.body)).contents[0].parts[0].text);
    return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(reply) }] } }],
      usageMetadata: { totalTokenCount: 50 } });
  };
  delete process.env.AI_SECOND_OPINION;
  assert.equal((await secondOpinion(pool, texts, send)).size, 0);
  assert.equal(prompts.length, 0);
  process.env.AI_SECOND_OPINION = "true";
  try {
    // Twelve posts a request; each pick maps back to its place in the full list.
    assert.deepEqual([...await secondOpinion(pool, texts, send)], [1, 13]);
    assert.equal(prompts.length, 2);
    for (const p of prompts) assert.doesNotMatch(p, /@|https?:|555/);
    assert.match(prompts[1], /Post count: 2\./);
    assert.equal((await one(pool, "select count(*)::int n from ai_usage where model='gemini-synthetic-review' and status='ok'")).n, 2);
    // An out-of-range pick is invalid output: nothing is lifted and the provider rests before the next batch.
    reply = { picks: [12] };
    assert.equal((await secondOpinion(pool, texts.slice(0, 12), send)).size, 0);
    assert.equal(prompts.length, 3);
    assert.equal((await secondOpinion(pool, texts.slice(0, 12), send)).size, 0);
    assert.equal(prompts.length, 3);
  } finally {
    delete process.env.AI_SECOND_OPINION;
    await pool.query("delete from quota_windows where provider='gemini'");
  }
});
