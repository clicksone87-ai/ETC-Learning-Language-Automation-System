import { ledgerTx, one, tx } from "./db.ts";
import { learnerQueries } from "./searches.ts";
import { cloud, cloudCall, providerLimits } from "./writer.ts";
import { providers, usageLedger } from "./workflow.ts";

export const planners = ["gemini","groq","openrouter"] as const;
type Planner = typeof planners[number];
const languages = [...new Set(learnerQueries.map(x => x.lang))];

// Keep each language with the same provider across UTC midnight. Only its
// phrases rotate. Delayed retries must not repeat another provider's languages.
export function ballot(provider: Planner, day: number) {
  return languages.filter((_,i) => planners[i%planners.length] === provider).map(lang => {
    const options = learnerQueries.filter(x => x.lang === lang && !/gmail|whatsapp|https?:|@/i.test(x.phrase));
    return {lang, choices:Array.from({length:Math.min(5,options.length)},
      (_,i) => options[(day+i)%options.length].phrase)};
  });
}

export function decodeVotes(data:unknown, rows:ReturnType<typeof ballot>) {
  if (!data || typeof data !== "object" || !("picks" in data) || Object.keys(data).length !== 1) return;
  if (!Array.isArray(data.picks) || data.picks.length !== rows.length) return;
  const picks:string[] = [];
  for (const [i, n] of data.picks.entries()) {
    if (!Number.isInteger(n) || n<0 || n>=rows[i].choices.length) return;
    picks.push(rows[i].lang + ":" + rows[i].choices[n]);
  }
  return picks;
}

// A transient failure can retry on a later planning sweep, after any provider
// deadline. An in-flight or interrupted attempt remains claimed for a full day.
const eligible = `search_plans.attempted <= now() - case
  when search_plans.outcome in ('Timeout','Unavailable','HTTP 429','Invalid output')
    or search_plans.outcome like 'HTTP 5__' then interval '5 minutes'
  else interval '24 hours' end
  or (search_plans.outcome='ok' and array(
    select split_part(v,':',1) from unnest(search_plans.selected) with ordinality as s(v,i) order by i
  ) is distinct from $2::text[])`;

// This task runs independently of the source loop. A busy writer takes priority.
export async function rankBatch(name:Planner, request = fetch) {
  if (process.env.AI_QUERY_PLANNING !== "true" || process.env.DISCOVERY_ENABLED !== "true" ||
      !providerLimits() || !planners.includes(name)) return;
  const rows = ballot(name,Math.floor(Date.now()/86400000));
  const claimArgs = [name, rows.map(row=>row.lang)];
  await tx(async d => {
    if (!(await one(d, `select 1 where not (select value::boolean from settings where key='paused')
      and not exists(select 1 from search_plans where provider=$1 and not (${eligible}))
      and not exists(select 1 from worker_jobs where queue='writing' and state in ('ready','running'))
      and pg_try_advisory_xact_lock(6111)`,claimArgs))) return;
    const state = (await providers(d)).find(s => s.id === name);
    if (!state) return;
    const p = cloud(name,state,request);
    if (!p.rank || !p.health()) return;
    // Commit the daily claim before dispatch. A restart cannot repeat a billed attempt.
    const claim = await ledgerTx(conn => one(conn,`insert into search_plans(provider,outcome)
      values($1,'pending') on conflict(provider) do update set attempted=now(),outcome='pending',selected='{}'
      where ${eligible} returning provider`,claimArgs));
    if (!claim) return;
    const prompt = 'Select the most natural search phrase in each row for a person requesting English tutoring, speaking practice, or exam help. Prefer first-person requests over ads, tutor offers or news. Return only JSON with one key "picks", an array of zero-based choice indices, exactly one per row in order. Row count: ' +
      rows.length + '.\n' + JSON.stringify(rows);
    const {record,reserve} = usageLedger(d);
    let outcome = "unavailable";
    const selected = await cloudCall(p,() => p.rank!(prompt), value => decodeVotes(value,rows),
      async (usage,id) => {outcome = usage.status; await record(usage,id);},reserve);
    await d.query("update search_plans set outcome=$2,selected=$3 where provider=$1",[name,outcome,selected ?? []]);
  });
}

export async function planSearches() {
  for (const name of planners) {
    try { await rankBatch(name); }
    catch { console.warn(JSON.stringify({provider:name, reason:"Could not rank search phrases"})); }
  }
}
