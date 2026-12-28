import { pathToFileURL } from "node:url";
import { classify } from "./intent.ts";
import { reviewDestination, restrictedSource } from "./contacts.ts";
import { pool, rows, settings, tx, type DB } from "./db.ts";

// Re-evaluate the original evidence only. No outreach, API calls, deletions, new
// grants or promotion of closed/suppressed records. Preserve reviewer decisions.
export async function recheckOpen(db: DB, apply = false, synthetic = false) {
  const cfg = await settings(db);
  const records = await rows(db, `select l.id,l.source,l.need,l.lang,l.service,l.url,l.body,l.published,l.contactable,
    l.reasons,l.intent,o.stage,o.review_status,o.demand_confirmed_at,
    (select reply_until from raw_events where opportunity=l.id order by id limit 1) reply_until,
    exists(select 1 from channels where opportunity=l.id and allowed and channel='Email') email
    from leads l join opportunities o on l.id=o.id
    where l.qualified and l.synthetic=$1 and o.contacted_at is null and o.removed_at is null
    order by o.id`, [synthetic]);
  const hold: number[] = [], restricted: number[] = [];
  const summary = { examined: records.length, preservedReviews: 0, keep: 0, hold: 0, contactReview: 0, eligibleEmail: 0 };
  const now = Date.now();
  for (const r of records) {
    if (r.demand_confirmed_at || r.review_status !== "Pending") {
      summary.preservedReviews++;
      continue;
    }
    const x = { text: r.body, url: r.url ?? undefined, published: r.published?.toISOString(),
      replyUntil: r.reply_until?.toISOString(), synthetic };
    const y = classify(x, ["inbound","owned"].includes(r.source), cfg.min_score, cfg.weights, now, r.source,
      r.reasons.includes("Request confirmed on second review"));
    const dedicated = restrictedSource(r.url);
    if (!y.qualified || !y.service || y.peerPractice || (dedicated && dedicated !== r.source)) {
      hold.push(r.id);
      continue;
    }
    summary.keep++;
    if (r.contactable && (!reviewDestination({ ...r, need: y.need }) ||
        y.need === "Child lessons" && r.need !== y.need)) restricted.push(r.id);
    else if (r.email && r.contactable) summary.eligibleEmail++;
  }
  summary.hold = hold.length;
  summary.contactReview = restricted.length;
  if (!apply) return summary;

  await db.query("select pg_advisory_xact_lock(6124)");
  const changes = await rows(db, `update opportunities o set
      qualified=case when o.id=any($1) then false else o.qualified end, stage='Review'
    where (o.id=any($1::int[]) or o.id=any($2::int[])) and o.synthetic=$3
      and o.qualified and o.review_status='Pending' and o.demand_confirmed_at is null
      and o.removed_at is null and o.contacted_at is null and o.stage not in ('Archived','Suppressed','Not interested')
      and exists(select 1 from leads l where l.id=o.id and l.qualified)
    returning o.id,o.qualified`, [hold, restricted, synthetic]);
  const ids = changes.map(r => r.id);
  if (ids.length) {
    await db.query(`update contact_permissions p set confirmed=false,updated=now() from contact_channels c
      where p.channel_id=c.id and c.opportunity=any($1::int[]) and p.status='Granted'
      and p.evidence in ('Contact listed in original request under owner policy',
        'Public request answered on the original post under owner policy')`, [ids]);
    await db.query(`update communication_drafts set status='Revoked'
      where opportunity=any($1::int[]) and status in ('Approved','Pending')`, [ids]);
    await db.query(`insert into audit_logs(action,ref,actor)
      select case when qualified then 'Recheck contact evidence' else 'Recheck learner evidence' end,
        id::text,'worker' from opportunities where id=any($1::int[])`, [ids]);
    await db.query("select pg_notify('leads','review')");
  }
  return { ...summary, changed: ids.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const apply = process.argv.length === 3 && process.argv[2] === "--apply";
    console.log(JSON.stringify(await tx(d => recheckOpen(d, apply))));
  } finally { await pool.end(); }
}
