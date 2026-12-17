import { pool, one } from "./db.ts";
const ok = await one(
  pool,
  "select 1 from heartbeats where name='worker' and seen>now()-interval '1 minute'",
);
await pool.end();
if (!ok) process.exit(1);
