import { pool, one } from "./db.ts";
const ok = await one(
  pool,
  "select 1 from heartbeats where name='worker' and seen>now()-interval '1 minute' and not exists(select 1 from worker_jobs where state='running' and lease<now())",
);
await pool.end();
if (!ok) process.exit(1);
