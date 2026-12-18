import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { app, closeLive } from "../src/server.ts";
import { migrate, pool } from "../src/db.ts";
import { execute } from "../src/worker.ts";
test("SYNTHETIC lead tabs: contacts, drafts, contacted and delete", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  await pool.query("delete from worker_jobs where state in ('ready','running')");
  const server = app().listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await closeLive();
    server.close();
    await pool.end();
  });
  const base = "http://127.0.0.1:" + (server.address() as any).port + "/api/";
  const call = async (path: string, body?: any, status = 200) => {
    const r = await fetch(base + path, {
      method: body ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-ETC": "1" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const x: any = await r.json();
    assert.equal(r.status, status, path + " " + JSON.stringify(x));
    return x;
  };
  const nonce = randomUUID();
  const phone = "+52 55 " + String(Date.now()).slice(-4) + " " + String(Date.now()).slice(-8, -4);
  const stream = (await fetch(base + "live")).body!.getReader();
  const { id } = await call("action", {
    action: "import",
    source: "manual",
    item: {
      text: "I need an English teacher for my job interview next month. WhatsApp " + phone + ". Ref " + nonce,
      synthetic: true,
    },
  });
  // A new qualified lead is pushed to open dashboards without a reload.
  let pushed = "";
  while (!pushed.includes("data: " + id + "\n")) {
    const chunk = await Promise.race([stream.read(), new Promise<never>((_, no) => setTimeout(() => no(Error("no live event")), 3000))]);
    pushed += new TextDecoder().decode(chunk.value);
  }
  await stream.cancel();
  for (let i = 0; i < 10 && (await execute()); i++) {}
  const find = async (tab: string) =>
    ((await call("list?tab=" + tab)) as any[]).find((r) => r.id === id);
  const row = await find("whatsapp");
  assert.ok(row, "lead with a phone shows in the WhatsApp tab");
  assert.equal(row.country, "Mexico");
  const wa = row.channels.find((c: any) => c.channel === "WhatsApp");
  assert.ok(wa.draft?.body.length > 20, "a pre-written message exists");
  assert.equal(wa.link, null, "synthetic previews never open a real channel");
  assert.equal(wa.draft.status, "Pending");
  assert.ok(row.reasons.includes("Explicit request"));
  assert.equal(await find("email"), undefined);
  const start = performance.now();
  await call("list?tab=leads");
  console.log(JSON.stringify({ listMs: Math.round(performance.now() - start) }));
  for (const term of ["entrevista", "English", "面接", "Mexico", "WhatsApp"]) {
    const matches = await call("list?tab=leads&q=" + encodeURIComponent(term));
    assert.ok(matches.some((lead: any) => lead.id === id), term);
  }
  const dash = await call("dash");
  assert.equal("bySource" in dash, false);
  assert.ok(Array.isArray(dash.byCountry) && Array.isArray(dash.byLanguage));
  assert.ok(Number.isFinite(Date.parse(dash.asOf)));
  assert.equal(dash.target, 250);
  assert.deepEqual(dash.last24, { qualified: 0, confirmed: 0, contactable: 0 },
    "synthetic examples do not advance the daily goal");
  await call("action", { action: "contacted", id, on: true });
  assert.equal(await find("leads"), undefined);
  assert.ok((await find("contacted")).contacted_at);
  await call("action", { action: "remove", id });
  const kept = await find("contacted");
  assert.ok(kept.removed_at, "removed lead stays in the Contacted history");
  assert.equal(await find("whatsapp"), undefined);
  await call("action", { action: "remove", id }, 400);
  // Its number is now suppressed, so a new post with it gets no contact channel.
  const again = await call("action", {
    action: "import",
    source: "manual",
    item: { text: "Looking for an English tutor, WhatsApp " + phone + ". Ref " + randomUUID(), synthetic: true },
  });
  const channels = await pool.query("select 1 from contact_channels where opportunity=$1", [again.id]);
  assert.equal(channels.rowCount, 0);
});
