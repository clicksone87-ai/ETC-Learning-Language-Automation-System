import { emailAddress, requestLink, reviewDestination, safeProfile } from "./contacts.ts";
import { z } from "zod";
import { romanTemplate } from "./locales.ts";
import { sha, itemSchema, norm, refusesContact, romanLanguage } from "./intent.ts";
import { ingest } from "./ingest.ts";
import { parseCSV, missing } from "./adapters.ts";
import { one, rows, check, audit, enqueue, ledgerTx, type DB } from "./db.ts";
import { cloud, limit, providerLimits, route, templates, type Context, type Usage } from "./writer.ts";
import { fit, evaluate, predict } from "./model.ts";
const env = process.env;
export async function mailboxConfigured(d: DB) {
  return !!(await one(d, "select 1 from heartbeats where name='gmail-configured' and seen>now()-interval '1 minute'"));
}
export const id = z.number().int().positive();
const short = z.string().trim().min(1).max(120),
  note = z.string().trim().min(4).max(900);
const channel = z.enum([
  "Email",
  "WhatsApp",
  "Phone",
  "Social",
  "Platform reply",
  "Inbound",
]);
const safeNote = note.refine(
  (t) => !/(?:https?:|@|\d{5}|[{}<>$]|guarantee|discount)/i.test(t),
);
const fields = z.object({
  hello: short,
  alt: short,
  intro: short,
  team: short,
  follow: short,
  focus: z.record(short, short),
  services: z.record(short, short),
  cta: z.string().max(140),
  subject: short,
  more: note,
  call: note,
});
export async function providers(d: DB) {
  const state = await rows(
    d,
    "select p.id,coalesce(sum(tokens),0)::int tpd,coalesce(sum(tokens) filter(where created>now()-interval '1 minute'),0)::int tpm,count(u.id)::int rpd,count(u.id) filter(where created>now()-interval '1 minute')::int rpm,count(u.id) filter(where status not in ('ok','pending'))::int errors, w.until_at,w.remaining,w.reset_info,w.retry_after from ai_providers p left join ai_usage u on u.provider=p.id and created>now()-interval '24 hours' left join quota_windows w on p.id=w.provider group by p.id,w.provider",
  );
  return state.map((s) => {
    const p = cloud(s.id, s),
      local = s.id === "local",
      rules = s.id === "rules";
    return {
      ...s,
      model: rules
        ? "Versioned templates"
        : local
          ? "Tone classifier"
          : p.model,
      configured:
        rules ||
        (local
          ? env.LOCAL_MODEL_ENABLED === "true"
          : p.validateConfiguration()),
      available: rules || (!local && p.health()),
      managed: providerLimits() && !local && !rules,
      limits: providerLimits() && !local && !rules ? [] : ["RPM", "RPD", "TPM", "TPD"].map((k) => limit(s.id, k)),
    };
  });
}
export function usageLedger(d: DB) {
  async function insertUsage(conn: DB, u: Usage): Promise<number> {
    await conn.query(
      "insert into ai_models values($1,$2) on conflict do nothing",
      [u.name, u.model],
    );
    const usage = await one(
      conn,
      "insert into ai_usage(provider,model,status,tokens,ms) values($1,$2,$3,$4,$5) returning id",
      [u.name, u.model, u.status, u.tokens, u.ms],
    );
    return usage.id;
  }
  const record = async (u: Usage, reservation?: number) => {
    // Offline writes roll back with the draft. A remote call spends quota even if the worker crashes.
    if (reservation === undefined) {
      await insertUsage(d, u);
      return;
    }
    await ledgerTx(async (conn) => {
      // Another model of the provider may have answered after the reservation.
      await conn.query("insert into ai_models values($1,$2) on conflict do nothing", [u.name, u.model]);
      const updated = await conn.query(
        "update ai_usage set status=$2,tokens=$3,ms=$4,model=$5 where id=$1 and status='pending'",
        [reservation, u.status, u.tokens, u.ms, u.model],
      );
      check(updated.rowCount === 1, "Missing provider reservation");
      await conn.query(
        "insert into quota_windows values($1,$2,$3,$4,$5) on conflict(provider) do update set until_at=greatest(quota_windows.until_at,$2),remaining=$3,reset_info=$4,retry_after=$5",
        [u.name, u.until, u.remaining, u.reset, u.retry],
      );
    });
  };
  return { record, reserve: (u: Usage) => ledgerTx(async conn => {
    // Reviewers, planners and writers can run concurrently in separate processes.
    await conn.query("select pg_advisory_xact_lock(6112,hashtext($1))", [u.name]);
    if (!(await providers(conn)).some(p => p.id === u.name && p.available)) return;
    return insertUsage(conn, u);
  }) };
}
// A lead that is no learner or repeats one leaves the list and its drafts are withdrawn.
async function withdraw(d: DB, lead: number, reason: string) {
  await d.query("update opportunities set qualified=false,stage='Archived' where id=$1 and removed_at is null and stage not in ('Suppressed','Not interested')", [lead]);
  await d.query("update communication_drafts set status='Revoked' where opportunity=$1 and status in ('Pending','Approved')", [lead]);
  await audit(d, reason, lead, "worker");
}
// Search snippets paste one request onto several posts, and some posts come back under many links.
export const wordRuns = (text: string) => {
  const w = norm(text).split(" ").filter(Boolean);
  // Fourteen words. Different people share stock sentences such as "I need an English teacher for my job interview".
  return new Set(w.slice(13).map((_, i) => w.slice(i, i + 14).join(" ")));
};
export async function generate(d: DB, payload: any, wait = false) {
  const { lead, channelId, kind } = payload;
  await d.query("select id from opportunities where id=$1 for update", [lead]);
  const l = await one(
    d,
    // Unsupported writing languages use English. The service must be verified.
    "select l.*,k.id service,t.lang,k.wording,k.cta,h.channel,t.parts,t.version from leads l join valid_services k on k.id=l.service join channels h on h.opportunity=l.id and h.allowed join lateral (select * from rule_templates where lang in (l.lang,'en') order by lang=l.lang desc,version desc limit 1)t on true where l.id=$1 and h.id=$2 and l.contactable and l.qualified and l.intent='Demand' and l.removed_at is null",
    [lead, channelId],
  );
  check(
    l,
    "A genuine request, active service and a contact for this channel are required",
  );
  check(reviewDestination(l), "Contact unavailable");
  // A run of words a drafted lead already has means the same request. Owner entries keep form wording.
  const runs = ["manual", "inbound", "owned"].includes(l.source) ? new Set<string>() : wordRuns(l.body ?? "");
  if (runs.size) for (const o of await rows(d, `select l.body from leads l where l.id<>$1 and l.synthetic=$2 and l.created>now()-interval '14 days'
    and exists(select 1 from communication_drafts c where c.opportunity=l.id and c.status in ('Pending','Approved'))`, [lead, l.synthetic]))
    if ([...wordRuns(o.body ?? "")].some((r) => runs.has(r))) return withdraw(d, lead, "Same request as an earlier lead");
  const previous = !!(await one(
    d,
    "select 1 from communication_events where opportunity=$1 and kind in ('Contacted','Replied')",
    [lead],
  ));
  check(kind !== "Follow-up" || previous, "A prior conversation is required");
  const roman = (l.lang === "hi" || l.lang === "ur") && romanLanguage(l.body);
  // The writer receives the verified topic and local copy only. Keep private requests local.
  const ctx: Context = {
    lang: l.lang, need: l.need, service: l.service, channel: l.channel,
    wording: l.wording, cta: l.cta, parts: roman && l.version === 1 ? romanTemplate : l.parts,
    kind, previous,
  };
  await d.query("select pg_advisory_xact_lock(6111)");
  const list = (await providers(d)).map((s) => cloud(s.id, s));
  const model =
    env.LOCAL_MODEL_ENABLED === "true"
      ? await one(
          d,
          "select m.artifact from (select model from model_deployments order by id desc limit 1) a join model_registry m on m.id=a.model",
        )
      : null;
  const { record, reserve } = usageLedger(d);
  const draft = await route(
    ctx,
    list,
    record,
    () =>
      model
        ? predict(model.artifact, {
            input: l.need,
            lang: l.lang,
            channel: l.channel,
            service: l.service,
          })
        : undefined,
    undefined,
    reserve,
  );
  if (draft.learner === false) return withdraw(d, lead, "Not a learner request when drafting");
  // While a free model is set up, a post no model has read waits for one instead of getting template copy.
  if (wait && ["rules", "local"].includes(draft.provider) && list.some((p) => p.validateConfiguration()))
    throw Error("AI writer busy");
  const row = await one(
    d,
    "insert into communication_drafts(opportunity,channel_id,kind,provider,subject,body,version) values($1,$2,$3,$4,$5,$6,$7) returning id",
    [
      lead,
      channelId,
      kind,
      draft.provider,
      draft.subject,
      draft.body,
      l.version,
    ],
  );
  await d.query("update opportunities set stage='Drafted' where id=$1", [lead]);
  await audit(d, "Draft generated", row.id, "worker");
  if (env.AUTO_APPROVE_DRAFTS === "true") await decide(d, row.id, lead, "Approved", draft.body);
  return row;
}
export async function train(d: DB, run: number) {
  check(env.TRAINING_ENABLED === "true", "Training disabled");
  const r = await one(d, "select * from training_runs where id=$1 for update", [
    run,
  ]);
  if (r.status === "Completed") return;
  const data = await dataset(d, r.dataset);
  const model = fit(data);
  const row = await one(
    d,
    "insert into model_registry(run,artifact) values($1,$2) returning id",
    [run, model],
  );
  const deployed = await one(
    d,
    "select a.model,m.artifact from (select model from model_deployments order by id desc limit 1) a left join model_registry m on m.id=a.model",
  );
  const test = data.filter((x) => x.split === "test");
  const metrics = {
    candidate: evaluate(model, test),
    rules: evaluate(undefined, test),
    current: evaluate(deployed?.artifact, test),
    validation: evaluate(
      model,
      data.filter((x) => x.split === "validation"),
    ),
  };
  const passed =
    test.length >= 2 &&
    metrics.candidate.accuracy > metrics.rules.accuracy &&
    metrics.candidate.accuracy >= metrics.current.accuracy;
  await d.query(
    "insert into model_evaluations(model,baseline,metrics,passed) values($1,$2,$3,$4)",
    [row.id, deployed?.model, metrics, passed],
  );
  await d.query(
    "update training_runs set status='Completed',log=$1,checkpoint=$2 where id=$3",
    [
      "Trained on " + model.counts.join(" / ") + " standard / warm examples",
      "model/" + row.id,
      run,
    ],
  );
  await audit(d, "Model evaluated", row.id, "worker");
}
export const dataset = (d: DB, n: number) =>
  rows(
    d,
    "select input,output,lang,service,channel,split from dataset_rows r join training_examples e on e.id=r.example where r.dataset=$1 and e.eligible and not exists(select 1 from communication_drafts c where c.id=e.draft and c.status='Revoked') order by e.id",
    [n],
  );
// One approval and permission check for retries, saving and logging. Locked while Drafts is checked.
export async function approvedDraft(d: DB, draft: number) {
  const m = await one(d, `select c.subject,r.correction as body,h.contact_ref,c.gmail_state,l.source,l.body request_body,l.need,l.url
    from communication_drafts c join communication_reviews r on r.draft=c.id and r.decision='Approved'
    join channels h on h.id=c.channel_id and h.opportunity=c.opportunity
    join leads l on l.id=c.opportunity join valid_services k on k.id=l.service
    where c.id=$1 and c.status='Approved' and h.channel='Email' and h.allowed
    and l.qualified and l.contactable and not l.synthetic and l.contacted_at is null for update of c`, [draft]);
  if (!m || !reviewDestination({ ...m, body: m.request_body })) return;
  return { to: m.contact_ref, subject: m.subject, body: m.body, gmail_state: m.gmail_state };
}
// Only approved emails are queued for Gmail Drafts. Post, WhatsApp and social replies are copied from the dashboard.
// Nothing is ever sent from here.
async function decide(d: DB, draft: number, lead: number, decision: "Approved" | "Rejected", body: string) {
  // A writer may have waited for a provider while permission or a deadline changed.
  if (decision === "Approved") {
    const current = await one(d, `select l.source,l.body,l.need,l.url from communication_drafts c
      join channels h on h.id=c.channel_id and h.opportunity=c.opportunity and h.allowed
      join leads l on l.id=c.opportunity and l.qualified and l.contactable
      join valid_services k on k.id=l.service
      where c.id=$1 and c.opportunity=$2 and c.status='Pending' for update of c`, [draft, lead]);
    check(current && reviewDestination(current),
      "Permission, service or draft changed");
  }
  await d.query("insert into communication_reviews(draft,decision,correction) values($1,$2,$3)", [draft, decision, body]);
  await d.query("update communication_drafts set status=$2 where id=$1", [draft, decision]);
  await d.query("update opportunities set stage=$2 where id=$1", [lead, decision === "Approved" ? "Approved" : "Review"]);
  if (decision === "Approved" && await approvedDraft(d, draft)) {
    const ready = await mailboxConfigured(d);
    await d.query("update communication_drafts set gmail_state=$2,gmail_error=null where id=$1",
      [draft, ready ? "Queued" : "Not connected"]);
    if (ready) await enqueue(d, "gmail", { draft }, "approved-gmail:" + draft, 3);
  }
}
export async function action(d: DB, a: any) {
  const key = short.parse(a.action);
  let ref = String(a.id ?? "").slice(0, 50);
  let result: any = {};
  switch (key) {
    case "import": {
      const source = short.parse(a.source);
      const s = await one(
        d,
        "select * from sources join source_credentials_metadata on id=source where id=$1",
        [source],
      );
      check(s?.enabled && s.authorized, "Approve the source before importing");
      const items = a.csv
        ? parseCSV(z.string().max(600000).parse(a.csv))
        : [itemSchema.parse(a.item)];
      result = await ingest(d, source, items);
      ref = source;
      break;
    }
    case "source": {
      const source = short.parse(a.id);
      const { enabled, authorized, interval } = z
        .object({
          enabled: z.boolean(),
          authorized: z.boolean(),
          interval: z.number().int().min(1).max(43200),
        })
        .parse(a);
      check(!enabled || authorized, "Confirm source permission");
      check(
        await one(d, "update sources set enabled=$2 where id=$1 returning id", [
          source,
          enabled,
        ]),
      );
      await d.query(
        "update source_credentials_metadata set authorized=$2 where source=$1",
        [source, authorized],
      );
      await d.query(
        "update source_configs set interval_min=$2 where source=$1",
        [source, interval],
      );
      ref = source + " " + (enabled ? "enabled" : "disabled");
      break;
    }
    case "query": {
      const { source, phrase, lang, market, interval } = z
        .object({
          source: short,
          phrase: short,
          lang: short,
          market: short,
          interval: z.number().int().min(1).max(43200),
        })
        .parse(a);
      check(
        await one(d, "select 1 from sources where id=$1 and kind='search'", [
          source,
        ]),
      );
      await d.query(
        "insert into discovery_queries(source,phrase,lang,market,interval_min) values($1,$2,$3,$4,$5) on conflict(source,phrase,lang,market) do update set interval_min=$5",
        [source, phrase, lang, market, interval],
      );
      ref = source;
      break;
    }
    case "toggleQuery":
      await d.query(
        "update discovery_queries set enabled=not enabled,next_run=now() where id=$1",
        [id.parse(a.id)],
      );
      break;
    case "addContact":
    case "permission": {
      const adding = key === "addContact";
      const { lead, type, evidence, contact: raw, expectedChannel } = z
        .object({
          lead: id,
          type: channel,
          evidence: note,
          contact: z.string().trim().min(3).max(1800),
          expectedChannel: id.optional(),
        })
        .parse(a);
      check(type === "Platform reply" || raw.length <= 180, "Contact is too long");
      if (adding) check(["Email","WhatsApp","Social","Platform reply"].includes(type), "Choose a supported channel");
      let contact = raw;
      if (type === "Email") check(emailAddress.safeParse(contact).success, "Enter one valid email address");
      if (type === "WhatsApp" || type === "Phone") {
        check(/^\+?[0-9 (.)-]+$/.test(raw), "Use a phone number with country code");
        contact = "+" + raw.replace(/\D/g, "");
        check(/^\+[1-9]\d{6,14}$/.test(contact), "Use a phone number with country code");
      }
      const allowed = await one(
        d,
        "select o.id,l.qualified,k.id service,l.url,l.body,l.source,l.need,o.contacted_at from opportunities o join leads l on l.id=o.id left join valid_services k on k.id=l.service where o.id=$1 and l.active_evidence for update of o",
        [lead],
      );
      check(allowed, "This record is closed");
      check(!refusesContact(allowed.body), "The request declines contact");
      check(reviewDestination(allowed), "Contact unavailable");
      if (adding || expectedChannel || type === "Platform reply") {
        check(allowed.qualified && !allowed.contacted_at, "Only open learner requests can be contacted");
      }
      if (type === "Platform reply")
        check(requestLink(allowed.url) === raw, "Use the original request link");
      if (adding || type === "Platform reply") {
        check(!await one(d, "select 1 where contact_suppressed($2) or exists(select 1 from channels where opportunity=$1 and not (allowed or needs_permission))", [lead,allowed.url]),
          "A channel is blocked or withdrawn");
      }
      check(
        !(await one(d, "select 1 where contact_suppressed($1)", [
          contact,
        ])),
        "Contact is suppressed",
      );
      if (type === "Social") check(safeProfile(contact), "Enter a public social profile");
      const existing = await one(d, "select id,contact_ref,needs_permission from channels where opportunity=$1 and channel=$2", [lead,type]);
      if (adding) check(!existing, "Channel already exists. Refresh the request.");
      if (expectedChannel) check(existing?.id === expectedChannel && existing.needs_permission &&
        existing.contact_ref === raw, "The contact changed. Review the request again.");
      const row = await one(
        d,
        "insert into contact_channels(opportunity,channel,contact_ref) values($1,$2,normalized_contact($3)) on conflict(opportunity,channel) do update set contact_ref=excluded.contact_ref returning id",
        [lead, type, contact],
      );
      await d.query(
        "insert into contact_permissions(channel_id,status,evidence) values($1,'Granted',$2) on conflict(channel_id) do update set status='Granted',confirmed=true,evidence=$2,updated=now()",
        [row.id, evidence],
      );
      await d.query(
        "update communication_drafts set status='Revoked' where channel_id=$1 and status in ('Approved','Pending')",
        [row.id],
      );
      await d.query(
        "update opportunities set stage='Contactable' where id=$1",
        [lead],
      );
      if ((existing?.needs_permission || adding) && allowed.qualified && allowed.service) {
        check(await one(d, "select 1 from channels where id=$1 and allowed", [row.id]), "Contact unavailable");
        await enqueue(d,"writing",{lead,channelId:row.id,kind:type === "Email" ? "Medium" : "Short"},"permission:"+row.id,4);
      }
      ref = String(lead);
      break;
    }
    case "revoke": {
      const n = id.parse(a.id);
      await d.query(
        "update contact_permissions set status='Revoked',updated=now() where channel_id=$1",
        [n],
      );
      await d.query(
        "update communication_drafts set status='Revoked' where channel_id=$1 and status in ('Approved','Pending')",
        [n],
      );
      await d.query(
        "update opportunities set stage='Review' where id=(select opportunity from channels where id=$1) and stage in ('Contactable','Approved','Drafted')",
        [n],
      );
      break;
    }
    case "stage": {
      const lead = id.parse(a.id),
        stage = short.parse(a.stage);
      check(await one(d, "select 1 from crm_status where name=$1", [stage]));
      const l = await one(d, "select * from leads where id=$1", [lead]);
      check(l && !l.removed_at && !["Suppressed","Not interested"].includes(l.stage), "Suppression is permanent");
      check(
        ![
          "Drafted",
          "Approved",
          "Contacted",
          "Contactable",
          "Qualified",
        ].includes(stage),
        "Use the corresponding review action",
      );
      if (["Suppressed", "Not interested"].includes(stage)) {
        await d.query(
          "insert into suppression_list select unnest(array[contact_hash(contact_ref),contact_hash(normalized_contact(contact_ref))]) from contact_channels where opportunity=$1 on conflict do nothing",
          [lead],
        );
        await d.query(
          "update contact_permissions set status='Revoked',updated=now() where channel_id in (select id from channels where opportunity=$1)",
          [lead],
        );
        await d.query(
          "update communication_drafts set status='Revoked' where channel_id in(select id from channels where not allowed) and status in ('Pending','Approved')",
        );
      }
      await d.query("update opportunities set stage=$1 where id=$2", [
        stage,
        lead,
      ]);
      await d.query(
        "insert into communication_events(opportunity,kind,note) values($1,$2,$3)",
        [lead, stage, z.string().max(600).optional().parse(a.note)],
      );
      ref = lead + " " + stage;
      break;
    }
    case "confirmDemand": {
      const lead = id.parse(a.id);
      // An intent label never grants contact or picks a service. Recheck eligibility on retries too.
      const row = await one(d, `select o.demand_confirmed_at from opportunities o
        join leads l on l.id=o.id where o.id=$1 and l.qualified
        and o.contacted_at is null for update of o`, [lead]);
      check(row, "Only current open requests can be confirmed");
      if (row.demand_confirmed_at) return { unchanged: true };
      await d.query("update opportunities set demand_confirmed_at=now() where id=$1", [lead]);
      break;
    }
    case "review": {
      const { lead, qualified, service } = z
        .object({ lead: id, qualified: z.boolean(), service: short.nullable() })
        .parse(a);
      if (await one(d, "select 1 from opportunities where id=$1 and review_status='Reviewed' and qualified=$2 and service is not distinct from $3", [lead, qualified, service]))
        return { unchanged: true };
      if (qualified)
        check(await one(d, "select 1 from leads where id=$1 and active_evidence and intent='Demand'", [lead]), "Request is closed or outside the age limit");
      if (service)
        check(
          await one(d, "select 1 from valid_services where id=$1", [service]),
        );
      check(
        await one(
          d,
          "update opportunities set qualified=$2,review_status='Reviewed',service=$3,demand_confirmed_at=case when $2 then demand_confirmed_at end,stage=case when $2 then 'Qualified' else 'Archived' end where id=$1 and removed_at is null and stage not in ('Suppressed','Not interested') returning id",
          [lead, qualified, service],
        ),
      );
      await d.query(
        "update communication_drafts set status='Revoked' where opportunity=$1 and status in ('Pending','Approved')",
        [lead],
      );
      if (qualified && service) {
        for (const h of await rows(d, "select id,channel from channels where opportunity=$1 and allowed", [lead])) {
          if (await one(d, `select 1 from worker_jobs where queue='writing' and state in ('ready','running')
            and payload->>'channelId'=$1 and key ~ '^(auto|permission|review):'`, [String(h.id)])) continue;
          await enqueue(d, "writing", { lead, channelId: h.id, kind: h.channel === "Email" ? "Medium" : "Short" },
            "review:" + h.id + ":" + (await one(d, "select txid_current() as id")).id, 4);
        }
      }
      ref = String(lead);
      break;
    }
    case "bulk": {
      const ids = z.array(id).min(1).max(50).parse(a.ids);
      await d.query(
        "update opportunities set stage='Review' where id=any($1) and stage in ('New','Qualified','Processing')",
        [ids],
      );
      ref = ids.join(",");
      break;
    }
    case "queueDraft": {
      const { lead, channelId, kind, requestId } = z
        .object({
          lead: id,
          channelId: id,
          kind: z.enum(["Short", "Medium", "Follow-up"]),
          requestId: z.uuid(),
        })
        .parse(a);
      check(
        await one(
          d,
          "select 1 from leads l join channels h on l.id=h.opportunity and h.allowed join valid_services v on l.service=v.id where l.id=$1 and h.id=$2 and l.qualified and l.contactable",
          [lead, channelId],
        ),
      );
      result = (await enqueue(
        d,
        "writing",
        { lead, channelId, kind },
        "draft:" + requestId,
        5,
      )) ?? { queued: true };
      ref = String(lead);
      break;
    }
    case "draft": {
      const { lead, channelId, kind } = z
        .object({
          lead: id,
          channelId: id,
          kind: z.enum(["Short", "Medium", "Follow-up"]),
        })
        .parse(a);
      result = await generate(d, { lead, channelId, kind });
      ref = String(lead);
      break;
    }
    case "decision": {
      const { draft, decision, body } = z
        .object({
          draft: id,
          decision: z.enum(["Approved", "Rejected"]),
          body: z.string().trim().min(5).max(1200),
        })
        .parse(a);
      const row = await one(
        d,
        "select c.* from communication_drafts c join channels h on h.id=c.channel_id join leads l on l.id=c.opportunity join valid_services k on k.id=l.service where c.id=$1 and c.status='Pending' and h.allowed and l.contactable and l.qualified for update of c",
        [draft],
      );
      check(row, "Permission, service or draft changed");
      await decide(d, draft, row.opportunity, decision, body);
      ref = draft + " " + decision;
      break;
    }
    case "contact": {
      const draft = id.parse(a.id);
      const row = await one(
        d,
        "select c.opportunity,l.source,l.body,l.need,l.url from communication_drafts c join channels h on h.id=c.channel_id join leads l on l.id=c.opportunity join valid_services k on k.id=l.service where c.id=$1 and c.status='Approved' and h.allowed and l.contactable and l.qualified and not l.synthetic for update of c",
        [draft],
      );
      check(row && reviewDestination(row), "Only approved, permitted, real messages can be logged");
      await d.query(
        "update communication_drafts set status='Logged' where id=$1",
        [draft],
      );
      await d.query(
        "insert into communication_events(opportunity,draft,kind,note) values($1,$2,'Contacted',$3)",
        [row.opportunity, draft, note.parse(a.note)],
      );
      await d.query("update opportunities set stage='Contacted',contacted_at=coalesce(contacted_at,now()) where id=$1", [
        row.opportunity,
      ]);
      break;
    }
    case "template": {
      const lang = z.string().refine(key => Object.hasOwn(templates, key)).parse(a.lang);
      const p = fields.parse(a.parts);
      check(
        Object.keys(templates[lang].focus).every((k) => p.focus[k]) &&
          Object.keys(templates[lang].services).every((k) => p.services[k]),
      );
      await d.query(
        "insert into rule_templates select $1,max(version)+1,$2 from rule_templates where lang=$1",
        [lang, p],
      );
      ref = lang;
      break;
    }
    case "service": {
      const k = z
        .object({
          id: short,
          name: short,
          description: note,
          audience: short,
          benefits: note,
          wording: short,
          cta: note,
          active: z.boolean(),
          verified: z.boolean(),
          url: z.url(),
          webpage: z.url(),
          valid_from: z.iso.date(),
          valid_until: z.iso.date().nullable(),
        })
        .parse(a);
      check(
        [k.url, k.webpage].every(
          (x) =>
            new URL(x).origin === "https://www.evolvingtheconversation.com",
        ),
      );
      await d.query(
        "update company_knowledge set name=$2,description=$3,audience=$4,benefits=$5,wording=$6,cta=$7,active=$8,verified=$9,url=$10,webpage=$11,valid_from=$12,valid_until=$13 where id=$1",
        Object.values(k),
      );
      await d.query(
        "update communication_drafts set status='Revoked' where opportunity in (select id from opportunities where service=$1) and status in ('Approved','Pending')",
        [k.id],
      );
      break;
    }
    case "settings": {
      const cfg = z
        .object({
          paused: z.boolean(),
          retention_days: z.number().int().min(1).max(3650),
          min_score: z.number().int().min(1).max(100),
          weights: z.array(z.number().int().min(0).max(100)).length(8),
        })
        .parse(a);
      check(
        cfg.weights.reduce((n, w) => n + w, 0) === 100,
        "Weights must total 100",
      );
      for (const [k, v] of Object.entries(cfg))
        await d.query("update settings set value=$2 where key=$1", [
          k,
          JSON.stringify(v),
        ]);
      ref = JSON.stringify(cfg);
      break;
    }
    case "retry":
      await d.query(
        "update worker_jobs set state='ready',run_at=now(),attempts=0 where id=$1 and state='dead'",
        [id.parse(a.id)],
      );
      break;
    case "example": {
      const { draft, tone, license, quality, approved } = z
        .object({
          draft: id,
          tone: z.enum(["standard", "warm"]),
          license: safeNote,
          quality: z.number().int().min(1).max(5),
          approved: z.boolean(),
        })
        .parse(a);
      const r = await one(
        d,
        "select c.kind,h.channel,l.lang,l.need,l.service,l.synthetic,c.status from communication_drafts c join leads l on l.id=c.opportunity join channels h on h.id=c.channel_id where c.id=$1 and c.status in ('Approved','Logged','Rejected')",
        [draft],
      );
      check(r, "Review the draft first");
      const digest = sha(
        [r.need, r.lang, r.service, r.channel, tone].join("|"),
      );
      await d.query(
        "insert into training_examples(draft,provenance,lang,channel,service,quality,license,input,output,digest,eligible) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)",
        [
          draft,
          r.synthetic ? "SYNTHETIC" : "Reviewed draft",
          r.lang,
          r.channel,
          r.service,
          quality,
          license,
          r.need,
          tone,
          digest,
          approved && quality >= 4 && r.status !== "Rejected",
        ],
      );
      ref = String(draft);
      break;
    }
    case "dataset": {
      const row = await one(
        d,
        "insert into datasets(name) values($1) returning id",
        [short.parse(a.name)],
      );
      const count = await d.query(
        "insert into dataset_rows select $1,id,case row_number() over(partition by output order by digest) % 5 when 0 then 'test' when 4 then 'validation' else 'train' end from training_examples e where eligible and not exists(select 1 from communication_drafts c where c.id=e.draft and c.status='Revoked')",
        [row.id],
      );
      check(count.rowCount, "No eligible examples");
      ref = String(row.id);
      break;
    }
    case "train": {
      check(env.TRAINING_ENABLED === "true", "Training disabled");
      const n = id.parse(a.id),
        data = await dataset(d, n);
      check(
        ["warm", "standard"].every((v) =>
          data.some((x) => x.split === "test" && x.output === v),
        ),
        "Need at least five examples of each tone",
      );
      const r = await one(
        d,
        "insert into training_runs(dataset,config,status) values($1,$2,'Queued') returning id",
        [
          n,
          {
            algorithm: "centroid",
            features: ["need", "channel", "service", "lang"],
          },
        ],
      );
      await enqueue(d, "training", { run: r.id }, "train:" + r.id);
      break;
    }
    case "deploy":
    case "rollback": {
      await d.query("select pg_advisory_xact_lock(6143)");
      const current = await one(
        d,
        "select * from model_deployments order by id desc limit 1",
      );
      const model = key === "deploy" ? id.parse(a.id) : current?.previous;
      if (key === "deploy")
        check(
          await one(
            d,
            "select 1 from model_evaluations where model=$1 and passed and baseline is not distinct from $2",
            [model, current?.model],
          ),
          "Benchmark must beat rules and match or beat current deployment",
        );
      else check(current, "No deployment");
      await d.query(
        "insert into model_deployments(model,previous,action) values($1,$2,$3)",
        [model, current?.model, key],
      );
      ref = String(model ?? "rules");
      break;
    }
    case "delete": {
      const lead = id.parse(a.id);
      await d.query(
        "delete from duplicate_clusters where id=(select cluster from opportunities where id=$1)",
        [lead],
      );
      break;
    }
    case "contacted": {
      const lead = id.parse(a.id),
        on = z.boolean().parse(a.on);
      const record = await one(d, "select * from leads where id=$1 and qualified", [lead]);
      check(record && !!record.contacted_at !== on, "Lead unavailable or state unchanged");
      if (on) check(reviewDestination(record), "Contact unavailable");
      if (on && !(record.synthetic && new URL(env.DATABASE_URL!).pathname === "/etc_test"))
        check(!record.synthetic && await one(d, `select 1 from communication_drafts c
          join channels h on h.id=c.channel_id and h.allowed
          join valid_services k on k.id=$2 where c.opportunity=$1 and c.status='Approved'`,
          [lead, record.service]), "Approve a permitted draft before logging contact");
      check(
        await one(
          d,
          "update opportunities set contacted_at=case when $2 then coalesce(contacted_at,now()) end,stage=case when $2 then 'Contacted' else 'Qualified' end where id=$1 returning id",
          [lead, on],
        ),
        "Lead not found",
      );
      await d.query(
        "insert into communication_events(opportunity,kind,note) values($1,$2,'Dashboard')",
        [lead, on ? "Contacted" : "Not contacted"],
      );
      ref = lead + (on ? " contacted" : " not contacted");
      break;
    }
    case "remove": {
      // Hidden except in Contacted. Its contacts are suppressed so rediscovery cannot bring it back.
      const lead = id.parse(a.id);
      check(
        await one(
          d,
          "update opportunities set removed_at=now() where id=$1 and removed_at is null returning id",
          [lead],
        ),
        "Lead not found",
      );
      await d.query(
        "insert into suppression_list select unnest(array[contact_hash(contact_ref),contact_hash(normalized_contact(contact_ref))]) from contact_channels where opportunity=$1 on conflict do nothing",
        [lead],
      );
      await d.query(
        "update communication_drafts set status='Revoked' where opportunity=$1 and status in ('Pending','Approved')",
        [lead],
      );
      ref = String(lead);
      break;
    }
    case "gmailSent": {
      const draft = id.parse(a.id);
      check((await approvedDraft(d, draft))?.gmail_state === "In Gmail", "No approved Gmail draft");
      const row = await one(
        d,
        "update communication_drafts set gmail_state='Sent',status='Logged' where id=$1 and gmail_state='In Gmail' returning opportunity",
        [draft],
      );
      check(row, "Draft not found");
      await d.query(
        "update opportunities set contacted_at=coalesce(contacted_at,now()),stage='Contacted' where id=$1",
        [row.opportunity],
      );
      await d.query(
        "insert into communication_events(opportunity,draft,kind,note) values($1,$2,'Contacted','Sent from Gmail')",
        [row.opportunity, draft],
      );
      ref = String(draft);
      break;
    }
    case "gmailRetry": {
      const draft = id.parse(a.id);
      check(await mailboxConfigured(d), "Connect Gmail first");
      check(await approvedDraft(d, draft), "Approval or permission changed");
      check(
        await one(
          d,
          "update communication_drafts set gmail_state='Queued' where id=$1 and gmail_state in ('Failed','Not connected') returning id",
          [draft],
        ),
      );
      await enqueue(d, "gmail", { draft }, "gmail:" + draft + ":" + Date.now(), 3);
      ref = String(draft);
      break;
    }
    default:
      check(false, "Unknown action");
  }
  await audit(d, key, ref);
  return result;
}
