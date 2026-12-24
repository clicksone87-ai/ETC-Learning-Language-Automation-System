import pg from "pg";
import fs from "node:fs";
import { library, phrases } from "./intent.ts";
import { learnerQueries, learnerTags } from "./searches.ts";
import { templates } from "./writer.ts";
// Each worker lane holds a connection through its request. Keep spare slots for heartbeats and page reads.
const lanes = Math.min(8, Math.max(1, Math.trunc(Number(process.env.WORKER_LANES)) || 1));
export const workerLanes = () => lanes;
const options = {
  connectionString: process.env.DATABASE_URL,
  max: 4 + 2 * lanes,
  connectionTimeoutMillis: 5000,
  statement_timeout: 15000,
};
// A draft request can hold the action lock, so keep a separate slot for its quota writes.
export const pool = new pg.Pool(options);
const ledger = new pg.Pool({ ...options, max: 1, allowExitOnIdle: true });
for (const db of [pool, ledger]) db.on("error", () =>
  console.error(JSON.stringify({ error: "database connection lost" })),
);
export type DB = Pick<pg.PoolClient, "query">;
export function ledgerTx<T>(fn: (d: DB) => Promise<T>) {
  return tx(fn, ledger);
}
export async function tx<T>(fn: (d: DB) => Promise<T>, db = pool): Promise<T> {
  const d = await db.connect();
  try {
    await d.query("BEGIN");
    const value = await fn(d);
    await d.query("COMMIT");
    return value;
  } catch (e) {
    await d.query("ROLLBACK");
    throw e;
  } finally {
    d.release();
  }
}
export async function rows(d: DB, sql: string, v: any[] = []) {
  return (await d.query(sql, v)).rows;
}
export async function one(d: DB, sql: string, v: any[] = []) {
  return (await rows(d, sql, v))[0];
}
export async function audit(
  d: DB,
  action: string,
  ref: any = "",
  actor = "owner",
) {
  await d.query("insert into audit_logs(action,ref,actor) values($1,$2,$3)", [
    action,
    String(ref),
    actor,
  ]);
}
export async function migrate() {
  await tx(async (d) => {
    await d.query("select pg_advisory_xact_lock(6100)");
    await d.query(
      "create table if not exists migrations(name text primary key, applied timestamptz default now())",
    );
    for (const name of fs
      .readdirSync("migrations")
      .filter((f) => f.endsWith(".sql"))
      .sort()) {
      if (await one(d, "select 1 from migrations where name=$1", [name]))
        continue;
      await d.query(fs.readFileSync("migrations/" + name, "utf8"));
      await d.query("insert into migrations(name) values($1)", [name]);
    }
    for (const [id, name] of [...library, ["und", "Unknown"]])
      await d.query(
        "insert into languages values($1,$2) on conflict do nothing",
        [id, name],
      );
    for (const [lang, parts] of Object.entries(templates))
      await d.query(
        "insert into rule_templates values($1,1,$2) on conflict do nothing",
        [lang, parts],
      );
    await d.query(
      `insert into discovery_queries(source,phrase,lang)
        select s.id,p.phrase,p.lang from jsonb_to_recordset($1) as p(phrase text,lang text)
        cross join sources s where s.kind='search' and s.enabled and not exists(
          select 1 from discovery_queries old where old.source=s.id and old.lang=p.lang and not old.enabled
        ) on conflict do nothing`,
      [JSON.stringify(phrases)],
    );
    // Skip disabled sources and suppressed languages. Intervals, permissions and quotas still apply.
    for (const [kind, terms] of [
      ["search", learnerQueries],
      ["tags", learnerTags],
    ] as const)
      await d.query(
        `insert into discovery_queries(source,phrase,lang)
          select s.id,p.phrase,p.lang from sources s
          cross join jsonb_to_recordset($1) as p(phrase text,lang text)
          where s.kind=$2 and s.enabled and exists (
            select 1 from discovery_queries q where q.source=s.id and q.enabled
            and (q.lang=p.lang or (s.kind='tags' and not exists (
              select 1 from discovery_queries old where old.source=s.id and old.lang=p.lang
            )))
          ) on conflict do nothing`,
        [JSON.stringify(terms), kind],
      );
    await d.query(
      "insert into discovery_queries(source,phrase,lang) select id,'','und' from sources where kind in ('page','feed','bot') on conflict do nothing",
    );
  });
}
export async function settings(d: DB) {
  return (await one(d, "select jsonb_object_agg(key,value) as s from settings"))
    .s;
}
export function check(v: any, msg = "Check the submitted values"): asserts v {
  if (!v) throw new Problem(msg);
}
export class Problem extends Error {}
export async function enqueue(
  d: DB,
  queue: string,
  payload: any,
  key: string,
  priority = 1,
  source?: string,
) {
  return one(
    d,
    "insert into worker_jobs(queue,payload,key,priority,source) values($1,$2,$3,$4,$5) on conflict(key) do nothing returning id",
    [queue, payload, key, priority, source],
  );
}
