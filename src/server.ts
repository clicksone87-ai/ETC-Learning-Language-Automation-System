import express from "express";
import type { PoolClient } from "pg";
import helmet from "helmet";
import compression from "compression";
import { timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { z } from "zod";
import {
  pool,
  one,
  rows,
  settings,
  migrate,
  tx,
  Problem,
  check,
} from "./db.ts";
import { nextPollSQL } from "./usage.ts";
import { searchTopics } from "./topics.ts";
import { sha, itemSchema } from "./intent.ts";
import { action, dataset, id, providers, mailboxConfigured } from "./workflow.ts";
import { ingest } from "./ingest.ts";
import { health, missing, meter } from "./adapters.ts";
import { dmLink, gmailLink, platform, requestLink, reviewDestination, safeProfile, whatsappLink } from "./contacts.ts";
const env = process.env;
function dailyTarget() {
  const value = Number(env.DAILY_QUALIFIED_TARGET);
  return Number.isSafeInteger(value) && value > 0 ? value : 250;
}
// Only return fixed operator guidance. Vendor bodies and configuration values stay private.
function sourceGuidance(id: string, status: string, failure: string | null) {
  if (status === "Discontinued") return "The publisher retired this X search connector. ETC keeps its history and makes no new requests.";
  if (status === "Credentials missing") {
    if (id === "reddit") return "Connect a Reddit app approved for this use with its OAuth client ID and secret.";
    if (id === "threads") return "Connect a Threads user token with keyword search permission.";
    if (id === "telegram") return "Connect a dedicated bot to one approved chat with message access and no webhook.";
    return "Complete this connection in the private local settings.";
  }
  if (status.startsWith("Degraded")) {
    switch (failure) {
      case "HTTP 400": return "The provider rejected the request. Check the connector parameters.";
      case "HTTP 401": return "The provider rejected the credentials. Check the token and its expiry.";
      case "HTTP 402": return "The provider requires payment. Wait for free access to reset.";
      case "HTTP 403": return "Access denied. Check the approved permissions for this account.";
      case "HTTP 429": return "The provider is limiting requests. The worker will wait before trying again.";
      case "Source paced": return "This month's Apify credit is being spread evenly. The next run starts when the pace allows.";
      case "Source quota exhausted": return "The local allowance has been used. A trial may have a lifetime limit.";
      case "Free plan not verified": return "The account check could not verify a free plan with a spending limit.";
      case "Search engine access restricted": return "An upstream search engine issued a challenge or refusal. ETC will wait before retrying.";
      case "Search engines timed out": return "The search engines timed out. Local search will retry with a different phrase.";
      case "Search engines unavailable": return "SearXNG is reachable, but upstream engines did not return usable results.";
      case "Network unavailable": return "This PC could not reach the internet. Searching tries again within minutes.";
    }
  }
  if (status === "Missing dates") return "Results without a required publication time were excluded.";
  if (id === "search") return "Local SearXNG skips results with opaque links that hide the destination.";
  if (id === "google" && meter(id) === "serper") return "Uses Serper with the past-week filter.";
}
const same = (a: unknown, b?: string) =>
  typeof a === "string" &&
  !!b &&
  timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const live = new Set<express.Response>();
let listening: Promise<PoolClient | undefined> | undefined;
function listen() {
  listening ??= pool
    .connect()
    .then(async (c) => {
      c.on("notification", (n) => {
        for (const r of live) r.write("data: " + n.payload + "\n\n");
      });
      // A dropped connection is replaced on the next browser connect.
      c.on("error", () => {
        listening = undefined;
        c.release(true);
        for (const response of live) response.end();
        live.clear();
      });
      await c.query("listen leads");
      return c;
    })
    .catch(() => (listening = undefined));
}
export async function closeLive() {
  for (const r of live) r.end();
  live.clear();
  const c = await listening;
  listening = undefined;
  c?.release();
}
setInterval(() => {
  for (const r of live) r.write(": ping\n\n");
}, 25000).unref();
export function app() {
  const api = express();
  api.disable("x-powered-by");
  api.set("json escape", true);
  api.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "upgrade-insecure-requests": null,
          "default-src": ["'self'"],
          "script-src": ["'self'"],
          "frame-ancestors": ["'none'"],
        },
      },
      strictTransportSecurity: false,
    }),
    // The live event stream must not be buffered by compression.
    compression({ filter: (req, res) => req.path !== "/api/live" && compression.filter(req, res) }),
  );
  api.get("/health", async (req, res) => {
    await pool.query("select 1");
    res.json({ ok: true });
  });
  // No login by design: access relies on the loopback port plus the host, origin and header checks below.
  api.use("/api", express.json({ limit: "800kb" }), async (req, res, next) => {
    res.set("Cache-Control", "no-store");
    const host = req.headers.host || "";
    if (
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ||
      (req.headers.origin && req.headers.origin !== "http://" + host) ||
      (req.method !== "GET" &&
        (!req.is("application/json") || req.get("X-ETC") !== "1"))
    ) {
      res.sendStatus(403);
      return;
    }
    if (req.path === "/inbound" && req.method === "POST") {
      if (
        !same(
          req.get("Authorization")?.replace(/^Bearer /, ""),
          env.INBOUND_TOKEN,
        ) ||
        (env.INBOUND_TOKEN?.length ?? 0) < 24 ||
        env.DISCOVERY_ENABLED !== "true"
      ) {
        res.sendStatus(403);
        return;
      }
      check(
        await one(
          pool,
          "select 1 from sources join source_credentials_metadata on source=id where id='inbound' and enabled and authorized",
        ),
      );
      await tx((d) => ingest(d, "inbound", [itemSchema.parse(req.body)]));
      res.json({ accepted: true });
      return;
    }
    next();
  });
  api.post("/api/action", async (req, res) => {
    const out = await tx(async (d) => {
      await d.query("select pg_advisory_xact_lock(6124)");
      const result = await action(d, req.body);
      // Deliver permission withdrawals to other tabs after the transaction commits.
      await d.query("select pg_notify('leads','action')");
      return result;
    });
    res.json(out);
  });
  api.get("/api/leads", async (req, res) => {
    const q = z
      .object({
        search: z.string().max(160).default(""),
        filter: z.string().max(80).default(""),
        page: z.coerce.number().int().min(1).max(100000).default(1),
        sort: z.enum(["score", "created"]).default("created"),
        source: z.string().max(40).default(""),
        lang: z.string().max(8).default(""),
      })
      .parse(req.query);
    const v = [q.search, q.filter, q.source, q.lang, (q.page - 1) * 15];
    const data = await rows(
      pool,
      "select l.*,(select demand_confirmed_at from opportunities where id=l.id) demand_confirmed_at,count(*) over()::int total from leads l where ($1='' or position(lower($1) in lower(body||' '||need||' '||source_name))>0) and ($2='' or stage=$2 or ($2='Hot' and score>=75 and qualified) or ($2='Eligible' and contactable) or ($2='All qualified' and qualified)) and ($3='' or source=$3) and ($4='' or lang=$4) order by " +
        (q.sort === "score" ? "score desc," : "") +
        "id desc limit 15 offset $5",
      v,
    );
    res.json(data);
  });
  api.get("/api/leads/:id", async (req, res) => {
    const v = [id.parse(Number(req.params.id))];
    const lead = await one(pool, "select l.*,o.demand_confirmed_at from leads l join opportunities o on o.id=l.id where l.id=$1", v);
    check(lead, "Opportunity no longer available");
    res.json({
      ...lead,
      related: await rows(
        pool,
        "select case when opportunity=$1 then candidate else opportunity end id,reason from semantic_matches where opportunity=$1 or candidate=$1",
        v,
      ),
      channels: await rows(
        pool,
        "select * from channels where opportunity=$1",
        v,
      ),
      evidence: await rows(
        pool,
        "select r.*,e.reason from raw_events r join opportunity_evidence e on r.id=e.event where opportunity=$1 order by id",
        v,
      ),
      drafts: await rows(
        pool,
        "select d.*,r.correction,h.channel,h.allowed from communication_drafts d left join communication_reviews r on r.draft=d.id join channels h on h.id=d.channel_id where d.opportunity=$1 order by d.id desc",
        v,
      ),
      events: await rows(
        pool,
        "select * from communication_events where opportunity=$1 order by id desc",
        v,
      ),
    });
  });
  api.get("/api/operations", async (_req, res) => {
    const [writers, plans, sources] = await Promise.all([
      providers(pool),
      rows(pool, "select provider,outcome,attempted from search_plans where attempted>now()-interval '24 hours'"),
      rows(pool, `select s.id,s.name,s.kind,s.enabled,c.authorized,h.success,h.failed,f.retry_after,r.failure,r.results,r.fetched,r.fresh,r.dated,
          ${nextPollSQL()} as next_poll
        from sources s join source_configs f on f.source=s.id
        join source_credentials_metadata c on c.source=s.id
        left join source_health h on h.source=s.id
        left join lateral (select failure,results,fetched,fresh,dated from discovery_runs
          where source=s.id and not synthetic order by created desc,id desc limit 1) r on true
        where s.enabled and s.kind<>'import'
        order by s.priority desc,s.name`),
    ]);
    res.json({
      writers: writers.filter((p) => !["rules", "local"].includes(p.id))
        .map(({id,configured,available,managed,limits,rpm,rpd,tpm,tpd,errors,until_at}) =>
          ({id,configured,available,managed,limits,rpm,rpd,tpm,tpd,errors,until_at,
            plan: plans.find(p => p.provider === id)})),
      sources: sources.map((s) => {
        let status = health(s);
        if (status === "Degraded" && /^(?:HTTP [0-9]{3}|Network unavailable|Search engines unavailable|Search engines timed out|Search engine access restricted|Source quota exhausted|Free plan not verified)$/.test(s.failure))
          status += " · " + s.failure;
        if (status === "Healthy" && s.results === 0) {
          status = s.fetched && s.fresh === 0
            ? s.dated ? "No fresh results" : "Missing dates"
            : "No new results";
        }
        if (s.id === "google" && !meter(s.id) && !missing(s.id).length)
          status += " · SearXNG fallback";
        return { name: s.name, status, success: s.success, retry: status === "Discontinued" ? null : s.retry_after,
          detail: sourceGuidance(s.id, status, s.failure),
          nextPoll: !missing(s.id).length && s.authorized ? s.next_poll : null };
      }),
    });
  });
  const real = "o.qualified and not o.synthetic";
  api.get("/api/dash", async (req, res) => {
    const q = (s: string) => rows(pool, s);
    const [totals, last24, byLanguage, byCountry, byDay, beat] = await Promise.all([
      one(
        pool,
        `select count(*)::int leads,count(*) filter(where o.created>=date_trunc('day',now(),'Asia/Karachi'))::int today,
          count(*) filter(where o.contacted_at is null)::int open,
          count(*) filter(where review.demand_confirmed_at is not null)::int confirmed,
          (select count(*)::int from opportunities x where x.contacted_at is not null and not x.synthetic) contacted,
          count(*) filter(where o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='WhatsApp'))::int whatsapp,
          count(*) filter(where o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='Email'))::int email,
          count(*) filter(where o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='Social'))::int dm,
          count(*) filter(where o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='Platform reply'))::int replies,
          count(*) filter(where o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel in ('Social','Platform reply')))::int "socialTotal"
         from leads o join opportunities review on review.id=o.id where ${real}`,
      ),
      one(pool, `select count(*)::int qualified,
          count(*) filter(where review.demand_confirmed_at is not null)::int confirmed,
          count(*) filter(where o.contactable)::int contactable
        from leads o join opportunities review on review.id=o.id
        where ${real} and o.created between now()-interval '24 hours' and now()`),
      q(`select o.language name,count(*)::int leads from leads o where ${real}
          group by o.language order by leads desc,name`),
      q(
        `select coalesce(o.country,'Unknown') country,count(*)::int leads from leads o where ${real} group by 1 order by (coalesce(o.country,'Unknown')='Unknown'),leads desc,country`,
      ),
      q(
        `select d::date::text as day,count(o.id)::int leads from generate_series((now() at time zone 'Asia/Karachi')::date-13,(now() at time zone 'Asia/Karachi')::date,interval '1 day') d
         left join leads o on ${real} and (o.created at time zone 'Asia/Karachi')::date=d::date group by d order by d`,
      ),
      one(pool, "select seen>now()-interval '1 minute' healthy, (select value::boolean from settings where key='paused') paused from heartbeats where name='worker'"),
    ]);
    res.json({
      totals,
      services: await q("select id,name from valid_services order by name"),
      asOf: new Date().toISOString(),
      target: dailyTarget(),
      last24,
      byLanguage,
      byCountry,
      byDay,
      worker: !!beat?.healthy,
      discovery: env.DISCOVERY_ENABLED === "true" && beat?.paused === false,
      gmail: await mailboxConfigured(pool),
      autoApprove: env.AUTO_APPROVE_DRAFTS === "true",
    });
  });
  // Live updates: one LISTEN connection fans out to every open dashboard.
  api.get("/api/live", async (req, res) => {
    listen();
    if (!(await listening)) { res.sendStatus(503); return; }
    res.set({ "Content-Type": "text/event-stream", Connection: "keep-alive" }).flushHeaders();
    res.write("retry: 3000\n\n");
    live.add(res);
    req.on("close", () => live.delete(res));
  });
  const showFixtures = new URL(env.DATABASE_URL!).pathname === "/etc_test";
  const tabs: Record<string, string> = {
    leads: "o.removed_at is null and o.contacted_at is null",
    whatsapp: "o.removed_at is null and o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='WhatsApp')",
    dm: "o.removed_at is null and o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel in ('Social','Platform reply'))",
    email: "o.removed_at is null and o.contacted_at is null and exists(select 1 from channels h where h.opportunity=o.id and h.allowed and h.channel='Email')",
    contacted: "o.contacted_at is not null",
  };
  api.get("/api/list", async (req, res) => {
    const p = z
      .object({
        tab: z.enum(["leads", "whatsapp", "dm", "email", "contacted"]),
        page: z.coerce.number().int().min(1).max(100000).default(1),
        q: z.string().max(120).default(""),
      })
      .parse(req.query);
    const data = await rows(
      pool,
      `select o.id,o.created,o.country,o.author,o.contacted_at,o.removed_at,o.synthetic,o.source,o.source_name,
        o.language,o.need,o.score,o.reasons,o.published,o.qualified as current,review.demand_confirmed_at,k.id service,o.body,o.url,
        (select reply_until from raw_events re where re.opportunity=o.id order by id limit 1) reply_until,
        (not coalesce(contact_suppressed(o.url),false) and not exists(
          select 1 from channels ch where ch.opportunity=o.id and not (ch.allowed or ch.needs_permission)
        )) as reviewable,
        coalesce((select json_agg(json_build_object('id',h.id,'channel',h.channel,'ref',h.contact_ref,
          'allowed',coalesce(h.allowed and o.qualified,false),'needsPermission',h.needs_permission and o.qualified,'draft',
          (select json_build_object('id',x.id,'subject',x.subject,'body',x.body,'status',x.status,
            'correction',v.correction,'gmail',x.gmail_state,'presence',x.gmail_presence,'error',case when x.gmail_state='Failed' then 'Gmail save failed' end)
           from communication_drafts x left join communication_reviews v on v.draft=x.id
           where x.channel_id=h.id and x.status<>'Revoked' and h.allowed and o.qualified and k.id is not null
           order by x.id desc limit 1)) order by h.channel)
          from channels h where h.opportunity=o.id and h.channel in ('WhatsApp','Email','Social','Platform reply')),'[]') channels,
        count(*) over()::int total
       from leads o join opportunities review on review.id=o.id left join valid_services k on k.id=o.service
       where ($3::boolean or not o.synthetic) and ${p.tab === "contacted" ? "true" : "o.qualified"} and ${tabs[p.tab]}
       and ($1='' or position(lower($1) in lower(concat_ws(' ',o.body,o.country,o.source_name,o.language,o.need,o.translation)))>0
         or o.need=any($4::text[])
         or (lower($1) in ('email','gmail','whatsapp','phone') and exists(
           select 1 from channels h where h.opportunity=o.id and h.allowed and o.qualified
           and h.channel=case when lower($1) in ('email','gmail') then 'Email' else 'WhatsApp' end)))
       order by ${p.tab === "contacted" ? "o.contacted_at desc," : ""}o.id desc limit 50 offset $2`,
      [p.q.trim(), (p.page - 1) * 50, showFixtures, searchTopics(p.q)],
    );
    res.json(
      data.map((r) => {
        const eligible = reviewDestination(r);
        return {
          ...r,
          body: r.body.slice(0,1500),
          reviewable: !!(r.reviewable && r.current && !r.contacted_at && !r.removed_at && eligible),
          url: r.reviewable ? requestLink(r.url) : null,
          channels: !eligible ? [] : r.channels.map((h: any) => {
            const body = h.draft?.correction ?? h.draft?.body ?? "";
            return {
              ...h,
              platform: h.channel === "Social" ? platform(h.ref) : h.channel,
              link: !h.allowed || r.synthetic || r.contacted_at || h.draft?.status !== "Approved"
                ? null
                : h.channel === "WhatsApp"
                  ? whatsappLink(h.ref, body)
                  : h.channel === "Email"
                    ? gmailLink(h.ref, h.draft?.subject ?? "", body)
                    : h.channel === "Platform reply"
                      ? (h.ref === r.url && r.reviewable ? requestLink(r.url) : null)
                      : safeProfile(h.ref) ? dmLink(h.ref, body) : null,
            };
          }),
        };
      }),
    );
  });
  api.get("/api/datasets/:id", async (req, res) => {
    res.json(await dataset(pool, id.parse(Number(req.params.id))));
  });
  api.get("/api/state", async (req, res) => {
    const lookup = (s: string) => rows(pool, s);
    const today = await one(
      pool,
      "select count(*)::int as unique,count(*) filter(where qualified)::int qualified,count(*) filter(where contactable)::int contactable,count(distinct lang) filter(where lang<>'und')::int languages,count(distinct country)::int countries,count(*) filter(where stage='Converted')::int converted,(select count(*)::int from raw_events r join opportunities o on o.id=r.opportunity where r.created>=current_date and not o.synthetic) discovered from leads where created>=current_date and not synthetic",
    );
    const sources = (
      await lookup(
        "select s.*,f.interval_min,f.retry_after,c.authorized,h.* from sources s join source_configs f on s.id=f.source join source_credentials_metadata c on c.source=s.id left join source_health h on h.source=s.id order by priority desc,name",
      )
    ).map((s) => ({ ...s, status: health(s), missing: missing(s.id) }));
    const ai = await providers(pool);
    const deployments = await lookup(
      "select * from model_deployments order by id desc limit 25",
    );
    ai.find((x) => x.id === "local").available =
      !!deployments[0]?.model && env.LOCAL_MODEL_ENABLED === "true";
    res.json({
      today,
      sources,
      ai,
      deployments,
      target: dailyTarget(),
      order: env.AI_PROVIDER_PRIORITY || "gemini,groq,mistral,openrouter,local,rules",
      discovery: env.DISCOVERY_ENABLED === "true",
      training: env.TRAINING_ENABLED === "true",
      cfg: await settings(pool),
      chart: await lookup(
        "select day::date::text AS day,count(o.id)::int total,count(o.id) filter(where qualified)::int qualified,count(o.id) filter(where contactable)::int contactable from generate_series(current_date-13,current_date,interval '1 day') day left join leads o on o.created::date=day::date and not synthetic group by day order by day",
      ),
      recent: await lookup(
        "select * from leads where intent='Demand' and not synthetic and stage not in ('Suppressed','Archived','Not interested') order by score desc,id desc limit 5",
      ),
      distribution: await lookup(
        "select stage,count(*)::int n from leads where not synthetic group by stage order by n desc",
      ),
      languages: await lookup("select * from languages order by name"),
      stages: (await lookup("select * from crm_status order by position")).map(
        (s) => s.name,
      ),
      services: await lookup(
        "select *,valid_from::text,valid_until::text from company_knowledge order by name",
      ),
      runs: await lookup(
        "select * from discovery_runs order by id desc limit 100",
      ),
      queries: await lookup(
        "select * from query_metrics order by enabled desc,yield desc,id desc",
      ),
      drafts: await lookup(
        "select d.*,h.channel,l.synthetic,r.correction from communication_drafts d join channels h on h.id=d.channel_id join leads l on l.id=d.opportunity left join communication_reviews r on r.draft=d.id order by (d.status='Pending') desc,d.id desc limit 100",
      ),
      events: await lookup(
        "select e.*,l.synthetic from communication_events e join leads l on l.id=e.opportunity order by id desc limit 100",
      ),
      usage: await lookup("select * from ai_usage order by id desc limit 100"),
      templates: await lookup(
        "select distinct on(lang) * from rule_templates order by lang,version desc",
      ),
      examples: await lookup(
        "select * from training_examples order by id desc limit 100",
      ),
      datasets: await lookup(
        "select d.*,count(*)::int examples,count(*) filter(where split='train')::int train,count(*) filter(where split='validation')::int validation,count(*) filter(where split='test')::int test from datasets d join dataset_rows r on d.id=r.dataset group by d.id order by d.id desc",
      ),
      trainingRuns: await lookup(
        "select * from training_runs order by id desc limit 100",
      ),
      models: await lookup(
        "select id,run,created from model_registry order by id desc",
      ),
      evaluations: await lookup(
        "select * from model_evaluations order by id desc",
      ),
      jobs: await lookup(
        "select id,queue,source,state,attempts,error,created from worker_jobs order by id desc limit 100",
      ),
      heartbeat: await one(
        pool,
        "select seen,seen>now()-interval '1 minute' healthy from heartbeats where name='worker'",
      ),
      logs: await lookup("select * from audit_logs order by id desc limit 100"),
    });
  });
  api.use(express.static("dist"));
  api.use(((err: any, req: any, res: any, next: any) => {
    const problem =
      err instanceof Problem
        ? err.message
        : err instanceof z.ZodError
          ? "Check " +
            (err.issues[0]?.path.join(".") || "input") +
            " for invalid or missing information"
          : err.code === "23505"
            ? "Already recorded"
            : err.code === "23503"
              ? "Check linked record"
              : null;
    if (!problem)
      console.error(
        JSON.stringify({
          error: "Request failed",
          code: String(err.code || "invalid").slice(0, 8),
        }),
      );
    res
      .status(problem ? 400 : err.status === 413 ? 413 : 500)
      .json({ error: problem || "Unable to complete this request" });
  }) as express.ErrorRequestHandler);
  return api;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await migrate();
  app().listen(4317, "0.0.0.0", () =>
    console.log(JSON.stringify({ status: "web started" })),
  );
}
