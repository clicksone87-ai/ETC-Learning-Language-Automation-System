import {
  pool,
  tx,
  one,
  rows,
  enqueue,
  migrate,
  settings,
  check,
  audit,
  workerLanes,
  type DB,
} from "./db.ts";
import { nextPollSQL } from "./usage.ts";
import { webEngines } from "./freshness.ts";
import { planSearches } from "./query-plan.ts";
import { conversationPhrases, learnerQueries, workplacePhrases } from "./searches.ts";
import { mentionsEnglishExam } from "./exams.ts";
import { classify, itemSchema, norm, requestText, sha } from "./intent.ts";
import { ProviderHttpError } from "./http.ts";
import { actorSources, adapter, missing, safeGet, fresh } from "./adapters.ts";
import { ingest } from "./ingest.ts";
import { reread } from "./review.ts";
import { enrich } from "./reader.ts";
import { train, generate, approvedDraft } from "./workflow.ts";
import { draftKey, gmailReady, mailboxPresence, removeDraft, saveDraft } from "./gmail.ts";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";
const examPhrases = learnerQueries.filter(q => mentionsEnglishExam(q.phrase)).map(q => q.phrase);
async function heartbeat(d: DB) {
  await d.query(
    "insert into heartbeats(name) values('worker') on conflict(name) do update set seen=now()",
  );
  if (gmailReady()) await d.query(
    "insert into heartbeats(name) values('gmail-configured') on conflict(name) do update set seen=now()",
  );
  else await d.query("delete from heartbeats where name='gmail-configured'");
}
export async function dueQueries(d: DB) {
  return rows(
    d,
    // Of six searches two favour requested regions, one uses English across countries and three rotate worldwide.
    `with history as (
      select q.source, q.lang, max(r.created) last_attempt, count(*) attempts
      from discovery_runs r join discovery_queries q on q.id=r.query_id
      where not r.synthetic group by q.source,q.lang
    ), web_history as (
      select q.lang,q.phrase,count(*) uses
      from discovery_runs r join discovery_queries q on q.id=r.query_id
      where q.source=any($3::text[]) and not r.synthetic and r.failure is null
        and r.created>now()-interval '24 hours'
      group by q.lang,q.phrase
    ), lang_yield as (
      select q.lang, count(*) runs, coalesce(sum(r.qualified),0) qualified
      from discovery_runs r join discovery_queries q on q.id=r.query_id join sources s on s.id=r.source
      where s.kind='search' and not r.synthetic and r.failure is null and r.created>now()-interval '14 days'
      group by q.lang
    ), rotation as (
      select m.*, l.last_attempt, coalesce(l.attempts,0) attempts, coalesce(t.total,0) total,
        coalesce(y.runs>=30 and y.qualified*100<y.runs, false) idle
      from query_metrics m left join history l using(source,lang)
      left join (select source,sum(attempts) total from history group by source) t using(source)
      left join lang_yield y using(lang)
    )
    select distinct on(m.source) m.*,s.priority,
      case when s.kind in ('feed','page') and m.phrase='' and m.lang='und' and m.interval_min=360
        then f.interval_min
        -- A paid actor query that read forty posts without one lead runs a quarter as often.
        when m.source like 'apify%' and m.results>=40 and m.qualified=0 then m.interval_min*4
        else m.interval_min end as poll_minutes
    from rotation m left join web_history h on m.source=any($3::text[]) and m.lang=h.lang and m.phrase=h.phrase
    join sources s on m.source=s.id join source_configs f on f.source=s.id join source_credentials_metadata c on c.source=s.id
    where s.enabled and c.authorized and m.enabled
    -- A seeded page/feed has one empty query. The old scheduler assigned the
    -- default six-hour phrase rotation on top of its configured poll interval.
    -- Recognize that exact legacy timestamp only, never a custom deferral.
    and (m.next_run<=now() or (s.kind in ('feed','page') and m.phrase='' and m.lang='und'
        and m.interval_min=360 and m.next_run=f.last_poll+interval '6 hours'))
    and (f.retry_after is null or f.retry_after<now()) and (f.last_poll is null or (${nextPollSQL()})<now())
    and (f.monthly_cap is null or coalesce((select sum(calls) from api_usage
      where month=date_trunc('month',now())::date and provider in ('search:'||s.id,s.id)),0)<f.monthly_cap)
    and not exists(select 1 from worker_jobs w where w.source=m.source and state in ('ready','running'))
    order by m.source,
     (s.kind='search' and m.total%3=0 and m.lang in ('es','pt','it','ar')) desc,
     (s.kind='search' and m.total%6=1 and m.lang='en') desc,
     -- A language with under one lead per hundred searches in two weeks waits three more days for its turn.
     m.last_attempt + case when s.kind='search' and m.idle then interval '3 days' else interval '0' end asc nulls first,
     md5(m.source||m.lang),
     -- Inside the chosen language, use two short post searches in four.
     -- Keep the remaining exam and general turns, plus all existing deferrals.
     (m.source in ('bluesky','lemmy') and m.attempts%4 in (0,1) and m.phrase=any($4::text[])) desc,
     ((m.phrase=any($1::text[]))=(m.attempts%2=0)) desc,
     coalesce(h.uses,0) asc,
     (m.source=any($3::text[]) and m.attempts%4=1 and m.phrase=any($5::text[])) desc,
     (m.runs=0) desc,
     ($2::boolean and s.kind='search' and m.lang||':'||m.phrase in (
       select unnest(selected) from search_plans where outcome='ok' and attempted>now()-interval '24 hours'
     )) desc,
     (m.yield+extract(epoch from now()-m.next_run)/86400) desc,
     md5(m.source||m.phrase),m.id`,
    [examPhrases, process.env.AI_QUERY_PLANNING === "true", webEngines, conversationPhrases, workplacePhrases],
  );
}
export async function schedule() {
  await tx(async (d) => {
    await heartbeat(d);
    const cfg = await settings(d);
    if (cfg.paused) return;
    await d.query(
      "update worker_jobs set state=case when attempts>=3 then 'dead' else 'ready' end, error='Lease expired' where id in (select id from worker_jobs where state='running' and lease<now() for update skip locked)",
    );
    await enqueue(
      d,
      "maintenance",
      {},
      "sweep:" + Math.floor(Date.now() / 3600000),
    );
    if (process.env.DISCOVERY_ENABLED !== "true") return;
    const due = await dueQueries(d);
    for (const q of due) {
      if (missing(q.source).length) continue;
      await enqueue(
        d,
        "discovery",
        { query: q.id, facebookGroups: Number(q.total) % 2 === 0 },
        "discover:" + q.id + ":" + q.next_run.getTime(),
        q.priority,
        q.source,
      );
      await d.query(
        "update discovery_queries set next_run=now()+make_interval(mins=>$2) where id=$1",
        [q.id, q.poll_minutes],
      );
      await d.query(
        "update source_configs set last_poll=now() where source=$1",
        [q.source],
      );
    }
  });
}
export async function scheduleMailboxChecks(d: DB) {
  const window = Math.floor(Date.now() / 3_600_000);
  for (const r of await rows(d, `select c.id, (c.status='Revoked' or h.channel<>'Email') as remove
    from communication_drafts c join contact_channels h on h.id=c.channel_id join opportunities o on o.id=c.opportunity
    where not o.synthetic and c.gmail_presence is distinct from 'Sent match'
      and ((c.gmail_state in ('In Gmail','Failed') and (c.status='Revoked' or h.channel<>'Email'))
        or (c.status='Approved' and c.gmail_state='In Gmail' and h.channel='Email'
          and coalesce(c.gmail_checked_at,'epoch')<now()-interval '50 minutes'))
      and not exists(select 1 from worker_jobs w where w.queue='gmail' and w.payload->>'draft'=c.id::text
        and w.state in ('ready','running'))
    order by c.id limit 100`)) {
    const action = r.remove ? "remove" : "check";
    await enqueue(d, "gmail", { draft: r.id, [action]: true }, "gmail-" + action + ":" + r.id + ":" + window, 3);
  }
}
// Extra lanes take only lead pipeline jobs, so drafts, Gmail and training still run one at a time.
export const pipeline = ["discovery", "normalization", "classification", "dedup"];
export async function execute(get = safeGet, queues?: string[]) {
  const job = await tx(async d => {
    // Serialize selection only. Release the lock before any provider or pipeline work.
    await d.query("select pg_advisory_xact_lock(6125)");
    return one(d,
    `update worker_jobs set attempts=attempts+1,lease=now()+interval '4 minutes',state='running' where id=(
 select id from worker_jobs w where state='ready' and run_at<=now() and not (select value::boolean from settings where key='paused') and not exists(select 1 from worker_jobs j where j.state='running' and j.source=w.source)
 and (w.queue<>'discovery' or not exists(select 1 from source_configs f
   where f.source=w.source and f.retry_after>now()))
 and ($1::text[] is null or w.queue=any($1::text[]))
 -- Ingest holds one global lock. A second one would only queue on it and time out.
 and (w.queue<>'dedup' or not exists(select 1 from worker_jobs j where j.state='running' and j.queue='dedup'))
 order by priority desc,run_at,id limit 1 for update skip locked) returning *`,
    [queues ?? null]);
  });
  if (!job) return false;
  const start = performance.now();
  try {
    await tx(async (d) => {
      // A lease may have expired between claim and this transaction.
      if (!(await one(d, "select 1 from worker_jobs where id=$1 and state='running' and attempts=$2 for update", [
        job.id, job.attempts,
      ]))) return;
      if (job.queue === "discovery") {
        let q = await one(
          d,
          "select q.* from discovery_queries q join sources s on q.source=s.id join source_credentials_metadata c on c.source=s.id where q.id=$1 and q.enabled and s.enabled and c.authorized for share",
          [job.payload.query],
        );
        // Preserve a phrase job queued before ELL switched to a single feed.
        if (!q && job.source === "stackexchange") q = await one(d, `select q.* from discovery_queries q
          join sources s on s.id=q.source join source_credentials_metadata c on c.source=q.source
          join discovery_queries old on old.id=$1 and old.source=q.source and old.phrase<>''
          where q.source='stackexchange' and q.phrase='' and q.lang='und' and q.enabled
            and s.enabled and s.kind='feed' and c.authorized for share`, [job.payload.query]);
        check(q && process.env.DISCOVERY_ENABLED === "true", "Disabled");
        check(q.source === job.source && !missing(job.source).length, "Disabled");
        const a = adapter(job.source, get);
        a.initialize();
        try {
          const found = await a.discover({ ...q, facebookGroups: job.payload.facebookGroups });
          if (found.retryAt) await d.query(
            "update source_configs set retry_after=greatest(retry_after,$2::timestamptz) where source=$1",
            [job.source, found.retryAt],
          );
          const { checkpoint } = found;
          const items = found.items.filter((x) => fresh(job.source, x));
          const lengths = items.map((x) => x.text.length);
          await enrich(pool, job.source, items);
          const originalLengths = Object.fromEntries(items.map((x,i) => [sha(x.text), lengths[i]]));
          const batch = await one(
            d,
            "insert into staging(query_id,items,checkpoint,started,fetched,dated,fresh,original_lengths) values($1,$2,$3,transaction_timestamp(),$4,$5,$6,$7) returning id",
            [q.id, JSON.stringify(items), checkpoint, found.items.length,
              found.items.filter((x) => !!x.published).length, items.length,originalLengths],
          );
          await enqueue(
            d,
            "normalization",
            { query: q.id, batch: batch.id },
            "norm:" + batch.id,
            job.priority + 1,
            job.source,
          );
        } finally {
          a.shutdown();
        }
      } else if (
        ["normalization", "classification", "dedup"].includes(job.queue)
      ) {
        const b = await one(
          d,
          "select b.* from staging b join discovery_queries q on q.id=b.query_id join sources s on s.id=q.source join source_credentials_metadata c on c.source=s.id where b.id=$1 and (q.enabled or (q.source='stackexchange' and q.phrase<>'' and exists(select 1 from discovery_queries n where n.source=q.source and n.lang='und' and n.phrase='' and n.enabled))) and s.enabled and c.authorized for update of b",
          [job.payload.batch],
        );
        check(b && process.env.DISCOVERY_ENABLED === "true", "Disabled");
        const items = itemSchema.array().parse(b.items);
        if (job.queue === "normalization") {
          const clean = items.filter((x) => norm(x.text).length >= 2);
          await d.query("update staging set items=$2 where id=$1", [
            b.id,
            JSON.stringify(clean),
          ]);
          await enqueue(
            d,
            "classification",
            job.payload,
            "classify:" + b.id,
            job.priority + 1,
            job.source,
          );
        } else if (job.queue === "classification") {
          const cfg = await settings(d);
          const label = (x: (typeof items)[number], reviewed = false, vetoed = false) =>
            classify(x, false, cfg.min_score, cfg.weights, Date.now(), job.source, reviewed, vetoed);
          const labels = items.map((x) => label(x));
          // Rules miss some requests and pass some pages and adverts. A free model rereads both kinds.
          const { lift, veto } = await reread(d, items.map((x) => requestText(x.text)), labels);
          for (const i of lift) labels[i] = label(items[i], true);
          for (const i of veto) labels[i] = label(items[i], false, true);
          await d.query("update staging set labels=$2 where id=$1", [
            b.id,
            JSON.stringify(labels),
          ]);
          await enqueue(
            d,
            "dedup",
            job.payload,
            "dedup:" + b.id,
            job.priority + 1,
            job.source,
          );
        } else {
          await ingest(
            d,
            job.source,
            items,
            b.query_id,
            performance.now() - (Date.now() - b.started.getTime()),
            b.labels,
            b,
          );
          await d.query(
            "update discovery_queries set checkpoint=$2 where id=$1",
            [b.query_id, b.checkpoint],
          );
          await d.query(
            "update source_configs set failures=0,retry_after=null where source=$1 and (retry_after is null or retry_after<=now())",
            [job.source],
          );
          await d.query("delete from staging where id=$1", [b.id]);
        }
      } else if (job.queue === "maintenance") {
        const cfg = await settings(d);
        // A draft withdrawn for any reason leaves Gmail Drafts too, and so does any copy that is not an email.
        if (gmailReady()) await scheduleMailboxChecks(d);
        await d.query(
          "delete from staging where created<now()-interval '24 hours' and not exists(select 1 from worker_jobs w where (w.payload->>'batch')::int=staging.id and w.state in ('ready','running'))",
        );
        await d.query("delete from sessions where expires<now()");
        await d.query(
          "delete from worker_jobs where state='done' and created<now()-interval '14 days'",
        );
        const removed = await d.query(
          "delete from duplicate_clusters where id in(select cluster from opportunities where stage in ('Archived','Suppressed','Not interested') and created<now()-make_interval(days=>$1) and not exists(select 1 from communication_drafts d where d.opportunity=opportunities.id and d.gmail_state in ('In Gmail','Failed') and d.gmail_presence is distinct from 'Sent match'))",
          [cfg.retention_days],
        );
        if (removed.rowCount)
          await audit(d, "Retention sweep", removed.rowCount, "worker");
      } else if (job.queue === "training") await train(d, job.payload.run);
      else if (job.queue === "writing") {
        await d.query("select pg_advisory_xact_lock(6124)");
        await generate(d, job.payload, process.env.AI_WRITER_REQUIRED === "true" &&
          Date.now() - +new Date(job.created) < 12 * 3600000);
        await d.query("select pg_notify('leads',$1)", [String(job.payload.lead)]);
      } else if (job.queue === "gmail") {
        await d.query("select pg_advisory_xact_lock(6124)");
        const id = job.payload.draft;
        const gone = job.payload.remove && await one(d, `select h.channel,h.contact_ref,c.gmail_message_id from communication_drafts c
          join contact_channels h on h.id=c.channel_id where c.id=$1 and c.gmail_state in ('In Gmail','Failed') and c.gmail_presence is distinct from 'Sent match'
          and (c.status='Revoked' or h.channel<>'Email') for update of c`, [id]);
        if (gone) {
          // The copy was saved with the learner's address only for email.
          await removeDraft(gone.channel === "Email" ? gone.contact_ref : "", id, undefined, gone.gmail_message_id ?? undefined);
          await d.query("update communication_drafts set gmail_state='Removed' where id=$1", [id]);
        }
        const m = job.payload.remove ? undefined : await approvedDraft(d, id);
        if (job.payload.check && m?.gmail_state === "In Gmail") {
          const saved = await one(d, "select gmail_message_id,created from communication_drafts where id=$1", [id]);
          const key = saved.gmail_message_id ?? draftKey(m.to, id);
          const presence = await mailboxPresence({ to: m.to, subject: m.subject, key, since: saved.created });
          await d.query("update communication_drafts set gmail_presence=$2,gmail_message_id=$3,gmail_checked_at=now() where id=$1",
            [id, presence, key]);
          await d.query("select pg_notify('leads','draft')");
        }
        if (!job.payload.check && m?.gmail_state === "Queued") {
          const key = draftKey(m.to, id);
          await d.query("update communication_drafts set gmail_message_id=$2 where id=$1", [id, key]);
          try {
            if (!gmailReady()) throw Error("Gmail unavailable");
            const presence = await saveDraft(m.to, m.subject, m.body, id);
            await d.query(
              "update communication_drafts set gmail_state='In Gmail',gmail_error=null,gmail_presence=$2,gmail_checked_at=now() where id=$1", [id, presence],
            );
          } catch {
            await d.query(
              "update communication_drafts set gmail_state='Failed',gmail_error='Gmail save failed' where id=$1", [id],
            );
          }
          await d.query("select pg_notify('leads','draft')");
        }
      } else throw Error("Invalid job");
      await d.query(
        "update worker_jobs set state='done',error=null,completed=now() where id=$1",
        [job.id],
      );
    });
  } catch (e) {
    const msg = (e as Error).message;
    // A draft waiting for a free model is not a failure either. It tries again when quotas may have reset.
    if (msg === "AI writer busy") {
      await pool.query("update worker_jobs set state='ready',attempts=attempts-1,run_at=now()+interval '15 minutes',error=$2 where id=$1",
        [job.id, msg]);
      return true;
    }
    // A pacing skip is not a failure: no run slot, no failure count, retry in two hours.
    if (msg === "Source paced" && job.source) {
      await tx(async (d) => {
        await d.query("update worker_jobs set state='dead',error=$2 where id=$1", [job.id, msg]);
        await d.query("update source_configs set retry_after=greatest(retry_after,now()+interval '2 hours') where source=$1", [job.source]);
      });
      return true;
    }
    // DNS and unreachable network errors are this PC's connection, not the source.
    const code = (e as { code?: string; cause?: { code?: string } })?.code ?? (e as { cause?: { code?: string } })?.cause?.code;
    const offline = job.queue === "discovery" &&
      (msg === "DNS timeout" || ["EAI_AGAIN", "ENOTFOUND", "ENETUNREACH", "EHOSTUNREACH", "ENETDOWN"].includes(code ?? ""));
    const reason = offline ? "Network unavailable" : /^HTTP \d{3}$/.test(msg)
      ? msg
      : ["Disabled", "Source quota exhausted", "Free plan not verified", "Search engines unavailable",
          "Search engines timed out", "Search engine access restricted",
          "Source timeout", "Local source unavailable", "Invalid search response", "Invalid source JSON",
          "Invalid source format"].includes(msg)
        ? msg
        : job.queue === "discovery"
          ? "Source request or format failed"
          : "Job failed";
    // Transport errors rotate to another phrase instead of stopping the source for a day.
    const localSearch = job.queue === "discovery" && job.source === "search" &&
      /^http:\/\/searxng:8080\/search$/.test(process.env.SEARX_URL ?? "") &&
      ["Source timeout","Local source unavailable","Search engines timed out","Invalid search response",
        "Invalid source JSON","Invalid source format"].includes(reason);
    // ddgs answers 502 when every engine came back empty and one of them refused. That is a quiet week, not an outage.
    const metaSearch = job.queue === "discovery" && job.source === "duckduckgo" && reason === "HTTP 502";
    // Tavily documents 429 as its per-minute limit, so it pauses briefly like a local transport error.
    const brief = localSearch || offline || metaSearch || (job.source === "tavily" && reason === "HTTP 429");
    const dead =
      localSearch || offline || metaSearch || reason === "Search engine access restricted" || job.attempts >= 3 ||
      ["Disabled", "Source quota exhausted", "Free plan not verified", "HTTP 401", "HTTP 402", "HTTP 403", "HTTP 407", "HTTP 429", "HTTP 451"].includes(reason);
    await tx(async (d) => {
      await d.query(
        "update worker_jobs set state=$2,run_at=now()+make_interval(mins=>$3),error=$4 where id=$1",
        [job.id, dead ? "dead" : "ready", 15 * job.attempts, reason],
      );
      if (job.source) {
        await d.query(
          "insert into discovery_runs(source,query_id,failure,latency) values($1,(select id from discovery_queries where id=$2),$3,$4)",
          [
            job.source,
            job.payload.query,
            reason,
            Math.round(performance.now() - start),
          ],
        );
        await d.query(
          `update source_configs set failures=failures+1,
            retry_after=greatest(retry_after,
              now()+make_interval(mins=>case
                when $4 then (array[10,20,40,60])[least(4,failures+1)]
                when failures>=2 or $2 then 1440 else 30 end),
              $3::timestamptz)
            where source=$1`,
          [job.source, dead, e instanceof ProviderHttpError ? e.retryAt ?? null : null, brief],
        );
        // These three actors share one token, account allowance and plan checks.
        if (actorSources.includes(job.source) && ["HTTP 402", "HTTP 429", "HTTP 503"].includes(reason)) {
          await d.query(
            `update source_configs f set retry_after=greatest(f.retry_after,failed.retry_after)
             from source_configs failed where failed.source=$1 and f.source<>$1 and f.source=any($2::text[])`,
            [job.source, actorSources],
          );
        }
      }
      if (job.queue === "training")
        await d.query("update training_runs set status=$2,log=$3 where id=$1", [
          job.payload.run,
          dead ? "Failed" : "Retrying",
          reason,
        ]);
      await audit(d, reason, job.id, "worker");
    });
    console.warn(JSON.stringify({ job: job.id, reason }));
  }
  return true;
}
// Requests can outlast the health check. Heartbeat on a separate connection but never past the lease.
export async function runBatch(next: () => Promise<boolean> = execute) {
  let deadline = 0;
  let pending: Promise<void> | undefined;
  const timer = setInterval(() => {
    if (pending || Date.now() >= deadline) return;
    pending = tx(heartbeat)
      .catch(() => { console.error(JSON.stringify({ error: "Worker heartbeat failed" })); })
      .finally(() => { pending = undefined; });
  }, 15_000);
  try {
    for (let i = 0; i < 5; i++) {
      deadline = Date.now() + 4 * 60_000;
      if (!(await next())) break;
    }
  } finally {
    clearInterval(timer);
    await pending;
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await migrate();
  if (gmailReady()) await tx(scheduleMailboxChecks);
  // A stopped worker's jobs hold no row lock. Hand them back now rather than after their lease.
  await pool.query(`update worker_jobs set state=case when attempts>=3 then 'dead' else 'ready' end, error='Worker restarted'
    where id in (select id from worker_jobs where state='running' for update skip locked)`);
  console.log(JSON.stringify({ status: "worker started" }));
  if (process.env.AI_QUERY_PLANNING === "true" && process.env.DISCOVERY_ENABLED === "true") {
    void planSearches();
    setInterval(() => { void planSearches(); }, 30 * 60_000).unref();
  }
  const forever = async (step: () => Promise<unknown>) => {
    while (true) {
      try {
        await step();
      } catch {
        console.error(JSON.stringify({ error: "Worker cycle failed" }));
      }
      await delay(5000);
    }
  };
  // Scheduling runs beside the lanes so one slow source cannot hold up the others.
  await Promise.all([
    forever(schedule),
    ...Array.from({ length: workerLanes() }, (_, n) =>
      forever(() => runBatch(n ? () => execute(safeGet, pipeline) : execute))),
  ]);
}
