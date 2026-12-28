import { check, one, pool, tx, type DB } from "./db.ts";

// Shared by scheduler and dashboard. Spreading the unused cap over the time left lets polling catch up after the host sleeps.
export function nextPollSQL(now = "now()") {
  // Apify actors (apify* ids) pace dollars in their adapter. Tavily may only speed up behind its account check.
  const paced = "f.monthly_cap>0 and f.source not like 'apify%'" +
    (process.env.TAVILY_PACE_FREE === "true" ? "" : " and f.source<>'tavily'");
  return `f.last_poll + make_interval(mins=>case when ${paced} then
    least(f.interval_min,greatest(10,ceil(
      extract(epoch from (date_trunc('month',${now})+interval '1 month'-${now})) / 60 /
      greatest(1,f.monthly_cap-coalesce((select sum(calls) from api_usage
        where month=date_trunc('month',${now})::date and provider in ('search:'||f.source,f.source)),0))
    )::int))
    else f.interval_min end)`;
}

// Serialize calls per account before taking a snapshot. Vendor free-only controls are still required.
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
export async function reserveSearch(source: string, service: string, actor?: ActorCharge) {
  // Commit before dispatch. A later job rollback cannot refund a vendor attempt.
  return tx(async (d) => {
    if (!(await capacity(d, source, service))) return false;
    if (service === "jina" && !(await reserveJina(d))) return false;
    // A rejected charge must not consume a search slot or vice versa.
    if (actor) await holdActor(d, actor);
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
// Owner-set Apify spend for one usage cycle. Unset keeps the free-credit default.
export function apifyBudgetUsd() {
  const v = Number(process.env.APIFY_BUDGET_USD ?? 4.5);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
export function actorBudget(used: number, cap: number, run = 10) {
  // Normalize binary floating point noise at exact cent boundaries.
  check(Number.isFinite(used) && used >= 0 && Number.isFinite(cap) && cap <= apifyBudgetUsd()
    && Number.isInteger(run) && run >= 1 && run <= 10, "Source quota exhausted");
  const cents = Math.ceil(Number((used * 100).toFixed(10)));
  const ceiling = Math.floor(Number((cap * 100).toFixed(10)));
  check(cents + run <= ceiling, "Source quota exhausted");
  return { cents, ceiling };
}
type ActorCycle = { start: number; end: number };
type ActorCharge = { used: number; cap: number; run: number; cycle?: ActorCycle };
type ActorLedger = { calls: number; held: Date; until: Date | null };

// A dataset response does not attest the final charge. Never release holds on
// a lagging or smaller balance, a calendar boundary, or an overlapping cycle.
export function actorCommitment({ used, cap, run, cycle }: ActorCharge, last?: ActorLedger, now = Date.now()) {
  const { cents, ceiling } = actorBudget(used, cap, run);
  // Allow the longest actor timeout (165 seconds) to finish in this cycle.
  if (cycle) check(cycle.start <= now && now + 180_000 < cycle.end, "Source paced");
  const reset = cycle && last && cycle.start >= last.held.getTime() &&
    (!last.until || cycle.start >= last.until.getTime());
  const calls = Math.max(cents, last && !reset ? last.calls : 0) + run;
  check(calls <= ceiling, "Source quota exhausted");
  const end = Math.max(cycle?.end ?? 0, last?.until?.getTime() ?? 0);
  return { calls, held: new Date(now), until: end ? new Date(end) : null };
}
async function holdActor(d: DB, charge: ActorCharge) {
  // Serialize all actors, including the first reservation after month rollover.
  await d.query("select pg_advisory_xact_lock(6144)");
  const last = await one(d, `select calls, apify_cycle_end as until,
      coalesce(apify_held_at, (month+interval '1 month') at time zone 'UTC') as held
    from api_usage where provider='apify:cents' order by month desc limit 1 for update`);
  const { calls, held, until } = actorCommitment(charge, last);
  await d.query(`insert into api_usage(provider,month,calls,apify_held_at,apify_cycle_end)
    values('apify:cents',date_trunc('month',$2::timestamptz at time zone 'UTC')::date,$1,$2,$3)
    on conflict(provider,month) do update set calls=excluded.calls,
      apify_held_at=excluded.apify_held_at, apify_cycle_end=excluded.apify_cycle_end`,
    [calls, held, until]);
}
export async function reserveActor(used: number, cap: number, run = 10, cycle?: ActorCycle) {
  return tx(d => holdActor(d, { used, cap, run, cycle }));
}
