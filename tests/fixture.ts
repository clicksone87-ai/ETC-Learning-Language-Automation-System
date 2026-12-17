import { app } from "../src/server.ts";
import { pool, migrate } from "../src/db.ts";
import assert from "node:assert/strict";
import { execute } from "../src/worker.ts";
assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
await migrate();
await pool.query(
  "insert into heartbeats(name) values('worker') on conflict(name) do update set seen=now()",
);
app().listen(4421, "127.0.0.1");
// Runs queued drafting jobs so the browser test sees pre-written messages.
setInterval(() => execute().catch(() => {}), 400);
