import test from "node:test";
import assert from "node:assert/strict";
import { googleDate, socialSites } from "../src/adapters.ts";

test("SYNTHETIC Google result dates and social-site search", () => {
  const now = Date.parse("2026-12-19T12:00:00Z");
  assert.equal(googleDate("3 days ago", now), "2026-12-16T12:00:00.000Z");
  assert.equal(googleDate("an hour ago", now), "2026-12-19T11:00:00.000Z");
  assert.equal(googleDate("2 weeks ago", now), "2026-12-05T12:00:00.000Z");
  assert.equal(new Date(googleDate("Dec 15, 2026", now)!).getDate(), 15);
  assert.equal(googleDate("Dec 25, 2026", now), undefined); // future
  assert.equal(googleDate("yesterday-ish", now), undefined);
  assert.equal(googleDate(undefined, now), undefined);
  assert.match(socialSites, /site:facebook\.com OR site:instagram\.com/);
});
