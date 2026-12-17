import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { migrate, one, pool, rows, tx } from "../src/db.ts";
import { ingest } from "../src/ingest.ts";
import { generate, providers } from "../src/workflow.ts";

test("SYNTHETIC cloud reservations and cooldowns survive draft rollback", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  const model = "synthetic-" + randomUUID();
  const original = globalThis.fetch;
  t.after(async () => {
    globalThis.fetch = original;
    await pool.end();
  });
  Object.assign(process.env, {
    DISCOVERY_ENABLED: "false",
    LOCAL_MODEL_ENABLED: "false",
    AI_FREE_ONLY: "true",
    CONFIRMED_FREE_PROVIDERS: "mistral",
    AI_PROVIDER_PRIORITY: "mistral,rules",
    MISTRAL_API_KEY: "synthetic",
    MISTRAL_MODEL: model,
    MISTRAL_RPD: "1",
    MISTRAL_RPM: "10",
    MISTRAL_TPM: "20000",
    MISTRAL_TPD: "20000",
  });
  await migrate();
  const state = async () =>
    (await providers(pool)).find((s) => s.id === "mistral")!;
  const usage = () => rows(pool,
    "select id,status,tokens from ai_usage where model=$1 order by id", [model],
  );
  const dispatched: { id: number; status: string; tokens: number }[] = [];
  globalThis.fetch = async (_url, options) => {
    // Observe the reservation from outside the still-open draft transaction.
    dispatched.push((await usage()).at(-1));
    if (dispatched.length > 1)
      return new Response(null, { status: 429, headers: { "Retry-After": "3600" } });
    const prompt = JSON.parse(String(options?.body)).messages[0].content;
    const choice = JSON.parse(prompt.slice(prompt.indexOf("\n") + 1))[0];
    return Response.json({
      usage: { total_tokens: 421 },
      choices: [{ message: { content: JSON.stringify(choice) } }],
    });
  };

  async function rollback(expected: string) {
    let draftId: number | undefined;
    await assert.rejects(tx(async (d) => {
      const { id: lead } = await ingest(d, "manual", [{
        synthetic: true,
        published: new Date().toISOString(),
        text: "SYNTHETIC. I need an English teacher for my job interview. Email me at " +
          model + "@fixture.invalid",
      }]);
      const channel = await one(d,
        "select id from channels where opportunity=$1 and allowed and channel='Email'", [lead],
      );
      const draft = await generate(d, { lead, channelId: channel.id, kind: "Short" });
      draftId = draft.id;
      const saved = await one(d,
        "select provider from communication_drafts where id=$1", [draftId],
      );
      assert.equal(saved.provider, expected);
      throw Error("SYNTHETIC failure after draft insert");
    }), /SYNTHETIC failure after draft insert/);
    assert.equal(await one(pool,
      "select 1 from communication_drafts where id=$1", [draftId],
    ), undefined);
  }

  await rollback("mistral");
  assert.equal(dispatched.length, 1);
  const first = dispatched[0].id;
  assert.deepEqual(dispatched[0], { id: first, status: "pending", tokens: 2000 });
  assert.deepEqual(await usage(), [{ id: first, status: "ok", tokens: 421 }]);
  const afterSuccess = await state();
  assert.equal(afterSuccess.rpd, 1);
  assert.equal(afterSuccess.tpd, 421);
  assert.equal(afterSuccess.available, false);
  await rollback("rules");
  assert.equal(dispatched.length, 1);

  // With room for more calls, a retry must still respect a remote cooldown.
  process.env.MISTRAL_RPD = "10";
  assert.equal((await state()).available, true);
  await rollback("rules");
  assert.equal(dispatched.length, 2);
  const second = dispatched[1].id;
  assert.deepEqual(dispatched[1], { id: second, status: "pending", tokens: 2000 });
  assert.deepEqual(await usage(), [
    { id: first, status: "ok", tokens: 421 },
    { id: second, status: "HTTP 429", tokens: 2000 },
  ]);
  const throttled = await state();
  assert.equal(throttled.rpd, 2);
  assert.equal(throttled.tpd, 2421);
  assert.equal(throttled.retry_after, "3600");
  assert.ok(+new Date(throttled.until_at) > Date.now());
  assert.equal(throttled.available, false);
  await rollback("rules");
  assert.equal(dispatched.length, 2);
});
