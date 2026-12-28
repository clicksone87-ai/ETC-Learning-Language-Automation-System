import { check, one, settings, enqueue, type DB } from "./db.ts";
import { canonical, classify, norm, refusesContact, requestText, sha, type Item } from "./intent.ts";
import { extract, declaredCountry, requestLink, restrictedSource, reviewDestination } from "./contacts.ts";
import { fresh, groupPost } from "./adapters.ts";
import { ageLimit, SOCIAL_DAYS, webEngines } from "./freshness.ts";
// Author profiles alone cannot authorize a message.
async function contacts(d: DB, id: number, x: Item, canDraft: boolean, source: string, child: boolean, length?: number, url?: string | null) {
  const original = requestText(x.text.slice(0, length));
  if (refusesContact(original)) return;
  const found = source === "tenders" ? extract(x.buyerEmail ?? "").filter(c => c.channel === "Email") :
    extract(original, x.authorUrl);
  // A blocked identity must never fall through to another posted contact or a new thread.
  const refs = [...found.map(c => c.ref), x.authorUrl, url].filter(Boolean);
  if (refs.length && await one(d,
    "select 1 from unnest($1::text[]) ref where contact_suppressed(ref) limit 1", [refs])) {
    await d.query("update opportunities set stage='Suppressed',qualified=false where id=$1", [id]);
    return "suppressed";
  }
  // Forum references and procurement addresses require individual review.
  const reviewOnly = child || ["forum", "community", "tutor", "rss", "wordreference", "stackexchange", "tenders"].includes(source);
  const posted = new Set(reviewOnly ? [] : extract(original).map((c) => c.ref));
  if (x.author)
    await d.query("update opportunities set author=$2 where id=$1", [
      id,
      x.author,
    ]);
  const phone = found.find((c) => c.country);
  const location = !reviewOnly && !x.country ? declaredCountry(original) : undefined;
  if (location)
    await d.query(
      "update opportunities set country=$2,geo_evidence=$3 where id=$1",
      [id, location, "Stated location in original request: " + location],
    );
  else if (phone && !x.country)
    await d.query(
      "update opportunities set country=$2,geo_evidence=$3 where id=$1",
      [id, phone.country, "Phone country code " + phone.ref],
    );
  for (const c of found) {
    const row = await one(
      d,
      "insert into contact_channels(opportunity,channel,contact_ref) values($1,$2,$3) on conflict(opportunity,channel) do nothing returning id",
      [id, c.channel, c.ref],
    );
    if (!row || !posted.has(c.ref)) continue;
    await d.query(
      "insert into contact_permissions(channel_id,status,evidence) values($1,'Granted',$2)",
      [row.id, "Contact listed in original request under owner policy"],
    );
    if (canDraft) await enqueue(
      d,
      "writing",
      { lead: id, channelId: row.id, kind: c.channel === "Email" ? "Medium" : "Short" },
      "auto:" + row.id,
      4,
    );
  }
  // A public request with no usable posted contact is answered on the post itself.
  // A search engine's article, listing or help page has no author to answer, only its social posts do.
  const fromSearch = webEngines.includes(source) || ["manual", "csv", "owned", "inbound"].includes(source);
  const link = fromSearch && ageLimit("google", url ?? undefined) !== SOCIAL_DAYS ? null : requestLink(url);
  if (!canDraft || reviewOnly || !link || await one(d,
    // An allowed contact already has a draft and a blocked one withdraws the whole request.
    "select 1 where contact_suppressed($2) or exists(select 1 from channels where opportunity=$1 and (allowed or not needs_permission))",
    [id, link])) return;
  const reply = await one(d,
    "insert into contact_channels(opportunity,channel,contact_ref) values($1,'Platform reply',$2) on conflict(opportunity,channel) do nothing returning id",
    [id, link]);
  if (!reply) return;
  await d.query("insert into contact_permissions(channel_id,status,evidence) values($1,'Granted',$2)",
    [reply.id, "Public request answered on the original post under owner policy"]);
  await enqueue(d, "writing", { lead: id, channelId: reply.id, kind: "Short" }, "post:" + reply.id, 4);
}
export async function ingest(
  d: DB,
  source: string,
  items: Item[],
  queryId?: number,
  start = performance.now(),
  labels?: ReturnType<typeof classify>[],
  metrics?: { fetched: number; dated: number; fresh: number; original_lengths?: Record<string, number> },
) {
  const cfg = await settings(d);
  const synthetic = items.filter((i) => i.synthetic).length;
  if (synthetic) check((await one(d, "select current_database() as name")).name === "etc_test",
    "Use the isolated etc_test database for synthetic records");
  check(
    !synthetic || synthetic === items.length,
    "Import synthetic and real items separately",
  );
  const run = await one(
    d,
    "insert into discovery_runs(source,query_id,results,synthetic,sample_count,fetched,dated,fresh) values($1,$2,$3,$4,$5,$6,$7,$8) returning id",
    [source, queryId, items.length, synthetic > 0, synthetic, metrics?.fetched, metrics?.dated, metrics?.fresh],
  );
  let duplicates = 0,
    qualified = 0,
    candidates = 0;
  const ids: number[] = [];
  await d.query("select pg_advisory_xact_lock(6123)");
  // Compare whole posts, including reposts with different introductions.
  await d.query("set local pg_trgm.similarity_threshold = 0.92");
  for (const [i, x] of items.entries()) {
    const only = restrictedSource(x.url);
    if (only && only !== source) {
      if (queryId != null) continue;
      check(false, "Use the dedicated source for this request");
    }
    if (!fresh(source, x) || (source === "tenders" && !(x.replyUntil && Date.parse(x.replyUntil) > Date.now()))) {
      if (queryId != null) continue;
      check(false, "Publication time is outside the permitted window or missing");
    }
    const text = norm(x.text),
      url = canonical(x.url && groupPost(x.url)),
      hash = sha((x.synthetic ? "synthetic:" : "") + text);
    check(text.length >= 2, "Text requires words");
    const match =
      (await one(
        d,
        `select o.id,case when r.source=$1 and r.external_id=$2 then 'Source identifier' when r.url=$3 or facebook_group_key(r.url)=facebook_group_key($3) then 'Canonical URL' else 'Exact text' end reason from raw_events r join opportunities o on o.id=r.opportunity where ((r.source=$1 and r.external_id=$2) or ((r.url=$3 or facebook_group_key(r.url)=facebook_group_key($3)) and ($2::text is null or r.external_id is null or r.source<>$1)) or r.digest=$4) and o.synthetic=$5 order by (r.external_id=$2 and r.source=$1) desc nulls last,(r.url=$3) desc nulls last limit 1`,
        [source, x.externalId || null, url, hash, x.synthetic],
      )) ??
      (text.length > 65 &&
        (await one(
          d,
          `select o.id,'Similar text' reason from duplicate_clusters c join opportunities o on o.cluster=c.id where c.normalized % $1 and similarity(c.normalized,$1)>.92 and o.synthetic=$2 order by similarity(c.normalized,$1) desc limit 1`,
          [text, x.synthetic],
        )));
    let id = match?.id;
    if (id) duplicates++;
    else {
      const c =
        labels?.[i] ??
        classify(
          x,
          ["inbound", "owned"].includes(source),
          cfg.min_score,
          cfg.weights, Date.now(), source,
        );
      if (c.demand) candidates++;
      if (c.qualified) qualified++;
      const service = c.service ?? (c.qualified && !c.peerPractice ? "general" : null);
      const cluster = await one(
        d,
        "insert into duplicate_clusters(digest,normalized) values($1,$2) returning id",
        [hash, text],
      );
      id = (
        await one(
          d,
          "insert into opportunities(cluster,source,lang,country,geo_evidence,service,qualified,stage,synthetic) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id",
          [
            cluster.id,
            source,
            c.lang,
            x.country || null,
            x.geoEvidence || null,
            service,
            c.qualified,
            c.qualified ? "Qualified" : c.demand ? "Review" : "Archived",
            x.synthetic,
          ],
        )
      ).id;
      await d.query("insert into classifications values($1,$2,$3,$4,$5,$6)", [
        id,
        c.demand ? "Demand" : "Rejected",
        c.confidence,
        c.need,
        c.reasons,
        c.matched,
      ]);
      await d.query("insert into lead_scores values($1,$2,$3)", [
        id,
        c.score,
        c.breakdown,
      ]);
      if (c.demand && x.translation && x.translation.length >= 50)
        await d.query(
          "insert into semantic_matches select $1,o.id,'Similar supplied translation and need' from opportunities o left join translations t on t.opportunity=o.id join classifications c on c.opportunity=o.id join duplicate_clusters cl on cl.id=o.cluster where o.id<>$1 and o.synthetic=$2 and c.need=$3 and similarity(coalesce(t.body,cl.normalized),$4)>.85 order by o.id desc limit 5 on conflict do nothing",
          [id, x.synthetic, c.need, norm(x.translation)],
        );
      if (x.translation)
        await d.query(
          "insert into translations values($1,'en',$2,'Supplied')",
          [id, x.translation],
        );
      const originalLength = metrics?.original_lengths?.[sha(x.text)];
      const original = x.text.slice(0, originalLength);
      const adultRequest = reviewDestination({source, body: original, need: c.need, url});
      const blocked = c.demand && !c.peerPractice && adultRequest &&
        await contacts(d, id, x, c.qualified && !!service, source, c.need === "Child lessons", originalLength, url) === "suppressed";
      if (c.qualified && blocked) qualified--;
      if (c.qualified && !blocked) await d.query("select pg_notify('leads',$1)", [String(id)]);
    }
    const r = await one(
      d,
      "insert into raw_events(run,source,external_id,url,body,digest,published,opportunity,reply_until) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id",
      [
        run.id,
        source,
        x.externalId || null,
        url,
        x.text,
        hash,
        x.published || null,
        id,
        source === "tenders" ? x.replyUntil : null,
      ],
    );
    await d.query("insert into opportunity_evidence values($1,$2,$3)", [
      r.id,
      match?.reason || "Original evidence",
      !!match,
    ]);
    ids.push(id);
  }
  await d.query(
    "update discovery_runs set qualified=$1,duplicates=$2,candidates=$3,latency=$4,results=$6 where id=$5",
    [
      qualified,
      duplicates,
      candidates,
      Math.round(performance.now() - start),
      run.id,
      ids.length,
    ],
  );
  return { id: ids[0], ids, duplicates, qualified, candidates };
}
