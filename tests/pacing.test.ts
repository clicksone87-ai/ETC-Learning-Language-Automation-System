import assert from "node:assert/strict";
import { test } from "node:test";
import { pool } from "../src/db.ts";
import { nextPollSQL } from "../src/usage.ts";

type Usage = [provider: string, month: string, calls: number][];

test("SYNTHETIC capped sources spread the unused monthly allowance evenly to month end", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  const d = await pool.connect();
  t.after(async () => { d.release(); await pool.end(); delete process.env.TAVILY_PACE_FREE; });
  await d.query("set timezone='UTC'");
  // The api_usage CTE shadows the table, so fixed clocks run on synthetic rows and nothing is written.
  const minutes = async (clock: string, source: string, interval: number, cap: number | null, usage: Usage = []) =>
    Number((await d.query(`with api_usage as (select * from jsonb_to_recordset($5::jsonb) u(provider text,month date,calls int))
      select extract(epoch from (${nextPollSQL("$1::timestamptz")})-f.last_poll)/60 n
      from (values ($2::text,$3::int,$4::int,$1::timestamptz)) f(source,interval_min,monthly_cap,last_poll)`,
      [clock, source, interval, cap, JSON.stringify(usage.map(([provider, month, calls]) => ({ provider, month, calls })))],
    )).rows[0].n);
  const dec = "2026-12-01";
  process.env.TAVILY_PACE_FREE = "true";
  // Month start: 44,640 minutes for 950 calls. Last month's calls do not count.
  assert.equal(await minutes("2026-12-01T00:00:00Z", "tavily", 48, 950, [["search:tavily", "2026-11-01", 900]]), 47);
  assert.equal(await minutes("2026-12-01T00:00:00Z", "google", 15, 1500), 15);
  // Mid-month: page-reader calls share the search cap.
  assert.equal(await minutes("2026-12-16T00:00:00Z", "firecrawl", 150, 280, [["search:firecrawl", dec, 60], ["firecrawl", dec, 40]]), 128);
  assert.equal(await minutes("2026-12-16T00:00:00Z", "contextdev", 110, 10000), 10);
  assert.equal(await minutes("2026-12-16T00:00:00Z", "duckduckgo", 5, 1000), 5);
  assert.equal(await minutes("2026-12-31T23:00:00Z", "exa", 60, 280, [["search:exa", dec, 100]]), 10);
  // Ten hours asleep: the same allowance over less time polls sooner.
  const exa: Usage = [["search:exa", dec, 82], ["search:you", dec, 200]];
  assert.equal(await minutes("2026-12-24T07:00:00Z", "exa", 60, 280, exa), 57);
  assert.equal(await minutes("2026-12-24T17:00:00Z", "exa", 60, 280, exa), 54);
  // SerpApi engines share one cap. On pace it keeps its hourly engine rotation.
  assert.equal(await minutes("2026-12-24T07:00:00Z", "serpapi", 60, 240, [["search:serpapi", dec, 75]]), 60);
  for (const calls of [280, 300])
    assert.equal(await minutes("2026-12-24T17:00:00Z", "you", 60, 280, [["search:you", dec, calls]]), 60);
  assert.equal(await minutes("2026-12-24T17:00:00Z", "hackernews", 30, null), 30);
  assert.equal(await minutes("2026-12-24T17:00:00Z", "apifyig", 600, 80, [["search:apifyig", dec, 9]]), 600);
  const tavily: Usage = [["search:tavily", dec, 212]];
  assert.equal(await minutes("2026-12-24T17:00:00Z", "tavily", 48, 950, tavily), 15);
  process.env.TAVILY_PACE_FREE = "false";
  assert.equal(await minutes("2026-12-24T17:00:00Z", "tavily", 48, 950, tavily), 48);
});
