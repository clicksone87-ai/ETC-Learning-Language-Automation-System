// Read one 24-hour cohort from the existing local stack. No provider calls,
// exports, contact details, post bodies or changes to the stored decisions.
import { execFileSync } from "node:child_process";
import { classify, type Item } from "../src/intent.ts";
import { fresh, webEngines } from "../src/adapters.ts";
import { extract } from "../src/contacts.ts";

type Observation = Omit<Item, "published" | "synthetic"> & {
  published: string | null; source: string; removed: boolean; stage: string;
  qualified: boolean; demand: boolean; confirmed: string | null;
  contactable: boolean; policy_permission: boolean;
};

// Only count classifier labels, never arbitrary words from the evidence.
function counts(labels: string[]) {
  const totals = new Map<string, number>();
  for (const label of labels) totals.set(label, (totals.get(label) ?? 0) + 1);
  return Object.fromEntries([...totals].sort(([a], [b]) => a.localeCompare(b)));
}

const end = process.argv[2] ? Date.parse(process.argv[2]) : Date.now();
if (!Number.isFinite(end) || end > Date.now()) throw Error("Specify a past UTC cutoff");
const start = end - 86_400_000;
const from = new Date(start).toISOString();
const until = new Date(end).toISOString();
const window = `created >= '${from}' and created < '${until}' and not synthetic`;
const sql = `begin read only;
select json_build_object(
  'coverage',(select json_build_object('firstRun',min(created),'lastRun',max(created),
      'longestGapSeconds',round(extract(epoch from greatest(max(created-previous),
        '${until}'::timestamptz-coalesce(max(created),'${from}'::timestamptz))),3))
    from (select created,lag(created,1,'${from}'::timestamptz) over(order by created) as previous
      from discovery_runs where ${window}) observed),
  'confirmationAvailable',exists(select 1 from migrations where name='014.sql' and applied <= '${from}'),
  'services',(select coalesce(json_agg(id),'[]') from valid_services),
  'config',(select json_object_agg(key,value) from settings where key in ('min_score','weights')),
  'runs',(select json_agg(r) from (
    select source,count(*) runs,count(failure) failures,sum(results) accepted,sum(duplicates) duplicates,
      sum(qualified) initial_qualified,
      case when count((to_jsonb(d)->>'fetched'))=count(*) filter(where failure is null) then sum((to_jsonb(d)->>'fetched')::int) end fetched,
      case when count((to_jsonb(d)->>'dated'))=count(*) filter(where failure is null) then sum((to_jsonb(d)->>'dated')::int) end dated,
      case when count((to_jsonb(d)->>'fresh'))=count(*) filter(where failure is null) then sum((to_jsonb(d)->>'fresh')::int) end fresh
    from discovery_runs d where ${window} group by source order by source
  ) r),
  'leads',(select json_agg(l) from (
    select o.source,e.body as text,e.url,e.published,o.country,o.geo_evidence as "geoEvidence",
      exists(select 1 from classifications c where c.opportunity=o.id and c.intent='Demand') demand,
      o.qualified,to_jsonb(o)->>'demand_confirmed_at' as confirmed,o.stage,o.removed_at is not null removed,
      exists(select 1 from channels h where h.opportunity=o.id and h.allowed) contactable,
      exists(select 1 from channels h where h.opportunity=o.id and h.allowed
         and h.evidence <> 'Posted publicly by the person in this request') policy_permission
    from (select * from opportunities where ${window}) o
    join lateral (select body,url,published from raw_events where opportunity=o.id order by id limit 1) e on true
  ) l)
);
rollback;`;
try {
  const result = execFileSync("docker", [
    "compose", "--env-file", ".env.local", "exec", "-T", "postgres",
    "psql", "-XqtA", "-U", "etc", "-d", "etc", "-v", "ON_ERROR_STOP=1",
  ], { input: sql, encoding: "utf8", maxBuffer: 128 * 1024 * 1024, stdio: "pipe" });
  const { config, runs, leads, services, confirmationAvailable, coverage } = JSON.parse(result);
  const rows: Observation[] = leads ?? [];
  const freshUnique = rows.flatMap(x => {
    const item = { ...x, synthetic: false, published: x.published ?? undefined };
    if (!fresh(x.source, item, end)) return [];
    const decision = classify(item, ["inbound", "owned"].includes(x.source),
      config.min_score, config.weights, end, x.source);
    return [{ ...x, decision, hasService: !!decision.service && services.includes(decision.service) }];
  });
  const eligible = freshUnique.filter(x => !x.removed && x.qualified && x.demand &&
    !["Suppressed", "Archived", "Not interested"].includes(x.stage));
  const replay = eligible.filter(x => x.decision.qualified);
  const replayFresh = freshUnique.filter(x => x.decision.qualified);
  const matched = replayFresh.filter(x => x.hasService);
  const datedMatched = matched.filter(x => x.published);
  // Count records, never addresses or numbers. A search result may include
  // text from another page. No hint changes permission or triggers a draft.
  const hints = freshUnique.flatMap(x => {
    if (x.removed || ["Suppressed","Not interested"].includes(x.stage)) return [];
    const types = new Set(extract(x.text).map(c => c.channel));
    if (!types.has("WhatsApp") && !types.has("Email")) return [];
    return [{ email: types.has("Email"), phone: types.has("WhatsApp"),
      search: webEngines.includes(x.source), decision: x.decision }];
  });
  const contactHints = {
    uniqueRecords: hints.length,
    email: hints.filter(x => x.email).length,
    phone: hints.filter(x => x.phone).length,
    searchContext: hints.filter(x => x.search).length,
    learnerRequests: hints.filter(x => x.decision.demand).length,
    qualified: hints.filter(x => x.decision.qualified).length,
    excluded: counts(hints.filter(x => !x.decision.demand).map(x => x.decision.reasons[0])),
  };
  const totals = (runs ?? []).reduce((t: Record<string, number | null>, r: any) => {
    for (const key of Object.keys(r)) {
      if (key === "source") continue;
      t[key] = t[key] === null || r[key] == null ? null : (t[key] ?? 0) + Number(r[key]);
    }
    return t;
  }, {});
  console.table((runs ?? []).map((r: any) => ({ ...r,
    retained: eligible.filter(x => x.source === r.source).length,
    replay: replay.filter(x => x.source === r.source).length,
    replayAllFresh: replayFresh.filter(x => x.source === r.source).length,
    withService: matched.filter(x => x.source === r.source).length,
    datedWithService: datedMatched.filter(x => x.source === r.source).length })));
  console.log(JSON.stringify({ from, until, coverage, totals, contactHints, unique: rows.length,
    datedUnique: rows.filter(x => x.published).length,
    storedQualified: rows.filter(x => x.qualified).length, eligible: eligible.length,
    datedEligible: eligible.filter(x => x.published).length,
    contactable: eligible.filter(x => x.contactable).length,
    // An older installation cannot distinguish a positive demand label from a
    // service assignment. Report unknown for any window without full coverage.
    reviewerConfirmed: confirmationAvailable
      ? eligible.filter(x => x.confirmed && Date.parse(x.confirmed) < end).length : null,
    freshUnique: freshUnique.length, replayAllFresh: replayFresh.length,
    replayDated: replayFresh.filter(x => x.published).length,
    replayWithMatch: matched.length, replayDatedWithMatch: datedMatched.length,
    freshByLanguage: counts(freshUnique.map(x => x.decision.lang)),
    replayByLanguage: counts(replayFresh.map(x => x.decision.lang)),
    replayByNeed: counts(replayFresh.map(x => x.decision.need)),
    datedServiceByNeed: counts(datedMatched.map(x => x.decision.need)),
    replayRetained: replay.length, replayWithPolicyPermissionAndMatch: replay.filter(x =>
      x.policy_permission && x.hasService).length,
  }));
} catch {
  console.error("Read-only cohort unavailable. Verify local Compose and the reporting window.");
  process.exitCode = 1;
}
