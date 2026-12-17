import assert from "node:assert/strict";
const base = "http://127.0.0.1:" + (process.env.PORT || 4317);
const r = await fetch(base + "/api/state");
assert.equal(r.status, 200);
const s = (await r.json()) as any;
assert.ok(s.heartbeat.healthy);
console.log(
  JSON.stringify({
    today: s.today,
    discovery: s.discovery,
    training: s.training,
    providers: s.ai.filter((p: any) => p.available).map((p: any) => p.id),
    sources: s.sources.length,
    services: s.services.length,
    queries: s.queries.length,
  }),
);
