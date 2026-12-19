import { check, one, pool, tx, type DB } from "./db.ts";

// Both the scheduler and the dashboard use this expression on source_configs f.
// Only adjust the shipped 48-minute cadence. Leave custom schedules alone.
// Keep at least 15 minutes between polls and never raise the monthly cap.
export function nextPollSQL() {
  const normal = "f.last_poll + make_interval(mins=>f.interval_min)";
  if (process.env.TAVILY_PACE_FREE !== "true") return normal;
  return `case when f.source='tavily' and f.interval_min=48 and f.monthly_cap=950 then
    f.last_poll + make_interval(mins=>greatest(15,ceil(
      extract(epoch from (date_trunc('month',now())+interval '1 month'-now())) /
      60 / greatest(1,950-coalesce((select calls from api_usage
        where provider='search:tavily' and month=date_trunc('month',now())::date),0))
    )::int))
    else ${normal} end`;
}

// Serialize readers and searches for one account before taking a fresh snapshot.
// A call ceiling only bounds attempts. Free-only vendor controls are still required.
const shared = new Set(["jina", "contextdev", "crawl4ai", "firecrawl"]);
async function capacity(d: DB, source: string, service: string) {
  const config = await one(d,
    "select monthly_cap from source_configs where source=$1 and (retry_after is null or retry_after<=now()) for update", [source]);
  if (!config?.monthly_cap || config.monthly_cap < 1) return false;
  const usage = await one(d, `select coalesce(sum(calls),0)::int lifetime,
      coalesce(sum(calls) filter(where month=date_trunc('month',now())::date),0)::int monthly
    from api_usage where provider='search:'||$1 or provider=$2`,
    [source, shared.has(service) ? service : null]);
  // The Google provider used by old attempts is unknown. Charge them to both routes.
  const limit: Record<string, number> = {
    searchapi: 100, serper: 2500, exa: 280, scrapingbee: trialCalls(),
  };
  return usage.monthly < config.monthly_cap &&
    (!(service in limit) || usage.lifetime < limit[service]);
}
export function trialCalls() {
  const limit = Number(process.env.SCRAPINGBEE_TRIAL_CALLS);
  return Number.isSafeInteger(limit) && limit > 0 && limit <= 66 ? limit : 0;
}
export async function reserveJina(d: DB) {
  const result = await d.query(`insert into api_usage(provider,month,calls)
    values('lifetime:jina',date '2000-01-01',1)
    on conflict(provider,month) do update set calls=api_usage.calls+1
    where api_usage.calls<280 returning calls`);
  return !!result.rowCount;
}
export async function reserveSearch(source: string, service: string) {
  // Commit before dispatch. A later job rollback cannot refund a vendor attempt.
  return tx(async (d) => {
    if (!(await capacity(d, source, service))) return false;
    if (service === "jina" && !(await reserveJina(d))) return false;
    await d.query(`insert into api_usage(provider,month,calls)
      values('search:'||$1,date_trunc('month',now()),1)
      on conflict(provider,month) do update set calls=api_usage.calls+1`, [source]);
    return true;
  });
}
export async function reserveReader(d: DB, name: string, cap: number): Promise<boolean> {
  if (!Number.isSafeInteger(cap) || cap <= 0) return false;
  if (shared.has(name)) {
    if (d === pool) return tx((client) => reserveReader(client, name, cap));
    if (!(await capacity(d, name, name))) return false;
    if (name === "jina" && !(await reserveJina(d))) return false;
  }
  const row = await one(d, `insert into api_usage(provider,month,calls)
    values($1,date_trunc('month',now()),1)
    on conflict(provider,month) do update set calls=api_usage.calls+1
    where api_usage.calls<$2 returning calls`, [name, cap]);
  return !!row && row.calls <= cap;
}
export function actorBudget(used: number, cap: number, run = 10) {
  // Normalize binary floating point noise at exact cent boundaries.
  check(Number.isFinite(used) && used >= 0 && Number.isFinite(cap) && cap <= 4.5
    && Number.isInteger(run) && run >= 1 && run <= 10, "Source quota exhausted");
  const cents = Math.ceil(Number((used * 100).toFixed(10)));
  const ceiling = Math.floor(Number((cap * 100).toFixed(10)));
  check(cents + run <= ceiling, "Source quota exhausted");
  return { cents, ceiling };
}
export async function reserveActor(used: number, cap: number, run = 10) {
  // The reported balance can lag. Compare against our committed high-water
  // mark in cents inside the upsert so two actors cannot both take the last run.
  // `run` is the actor's own charge limit in cents, so cheap actors book less.
  const { cents, ceiling } = actorBudget(used, cap, run);
  check(await one(pool, `insert into api_usage(provider,month,calls)
    values('apify:cents',date_trunc('month',now()),$1::int+$3)
    on conflict(provider,month) do update
      set calls=greatest(api_usage.calls,$1)+$3
    where greatest(api_usage.calls,$1)+$3 <= $2 returning calls`,
    [cents, ceiling, run]), "Source quota exhausted");
}
