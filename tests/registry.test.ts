import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { pool, one, migrate, tx } from "../src/db.ts";
import { train, action } from "../src/workflow.ts";
test("model evaluation, explicit deployment and rollback to rules", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  t.after(async () => {
    await pool.end();
  });
  process.env.TRAINING_ENABLED = "true";
  await migrate();
  await tx(async (d) => {
    const ds = await one(
      d,
      "insert into datasets(name) values($1) returning id",
      ["SYNTHETIC " + randomUUID()],
    );
    for (const tone of ["standard", "warm"])
      for (const split of ["train", "validation", "test"]) {
        const label = tone === "warm" ? "Presentations" : "Meetings";
        const r = await one(
          d,
          "insert into training_examples(provenance,lang,channel,service,quality,license,input,output,digest,eligible) values('SYNTHETIC','en','Email','professional',5,'Synthetic test',$1,$2,$3,true) returning id",
          [label, tone, randomUUID()],
        );
        await d.query("insert into dataset_rows values($1,$2,$3)", [
          ds.id,
          r.id,
          split,
        ]);
      }
    const job = await one(
      d,
      "insert into training_runs(dataset,status) values($1,'Queued') returning id",
      [ds.id],
    );
    const previous = await one(
      d,
      "select model from model_deployments order by id desc limit 1",
    );
    await train(d, job.id);
    const m = await one(d, "select * from model_registry where run=$1", [
      job.id,
    ]);
    const evaluation = await one(
      d,
      "select * from model_evaluations where model=$1",
      [m.id],
    );
    assert.equal(evaluation.passed, true);
    assert.equal(
      (
        await one(
          d,
          "select model from model_deployments order by id desc limit 1",
        )
      )?.model,
      previous?.model,
    );
    await action(d, { action: "deploy", id: m.id });
    assert.equal(
      (
        await one(
          d,
          "select model from model_deployments order by id desc limit 1",
        )
      ).model,
      m.id,
    );
    await action(d, { action: "rollback" });
    assert.equal(
      (
        await one(
          d,
          "select model from model_deployments order by id desc limit 1",
        )
      ).model,
      previous?.model ?? null,
    );
  });
});
