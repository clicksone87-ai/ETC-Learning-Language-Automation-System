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
  assert.match(socialSites, /site:facebook\.com OR site:reddit\.com/);
});

test("SYNTHETIC opaque Google links resolve only through Google's own redirect header", async () => {
  const { resolveGoogleLinks } = await import("../src/adapters.ts");
  const data = { results: [
    { title: "a", url: "http:///url?opi=1&q=CAESopaque1" },
    { title: "b", url: "http:///url?opi=1&q=CAESopaque2" },
    { title: "c", url: "https://fixture.invalid/direct" },
  ] };
  const asked: string[] = [];
  const get = (async (u: string) => {
    asked.push(u);
    const location = u.includes("opaque1") ? "https://www.facebook.com/groups/1/posts/2/" : "https://google.com/url?q=x";
    return new Response(null, { status: 302, headers: { location } });
  }) as unknown as typeof fetch;
  await resolveGoogleLinks(data, get);
  assert.ok(asked.every(u => u.startsWith("https://www.google.com/url?")));
  assert.equal(asked.length, 2);
  assert.equal(data.results[0].url, "https://www.facebook.com/groups/1/posts/2/");
  assert.equal(data.results[1].url, "http:///url?opi=1&q=CAESopaque2"); // a wrapper is never a destination
  assert.equal(data.results[2].url, "https://fixture.invalid/direct");
});

test("SYNTHETIC tutor marketplace pages are sellers, not learners", async () => {
  const { classify } = await import("../src/intent.ts");
  const text = "SYNTHETIC Looking to learn TOEIC in Malaysia? I need an English tutor for TOEIC.";
  assert.equal(classify({ text, url: "https://superprof.com.my/lessons/toeic/malaysia", synthetic: true }).demand, false);
  assert.equal(classify({ text, url: "https://www.preply.com/en/tutor/1", synthetic: true }).demand, false);
});

test("SYNTHETIC Russian and Ukrainian tutor marketplaces and listing titles are sellers", async () => {
  const { classify } = await import("../src/intent.ts");
  const text = "SYNTHETIC Ищу репетитора по английскому для взрослых.";
  for (const url of ["https://profi.ru/repetitor/english/", "https://buki.com.ua/uk/teachers/english/", "https://www.repetit.ru/repetitors/angliyskiy-yazyk/"])
    assert.equal(classify({ text, url, synthetic: true }).demand, false, url);
  for (const listing of ["SYNTHETIC 3428 лучших репетиторов по английскому. Репетитор по английскому для взрослых от 600 руб./ч!",
    "SYNTHETIC 13 808 лучших индивидуальных репетиторов по английскому в Москве", "SYNTHETIC Ищу репетитора по английскому. Занятия от 450 рублей/ч"])
    assert.equal(classify({ text: listing, url: "https://fixture.invalid/tutors", synthetic: true }).demand, false, listing);
  assert.equal(classify({ text, url: "https://fixture.invalid/post", synthetic: true }).demand, true);
});

test("SYNTHETIC learners in the owner's Facebook groups are leads, academy posts are not", async () => {
  const { classify } = await import("../src/intent.ts");
  const now = Date.parse("2026-12-20T00:00:00Z");
  const post = (text: string) => classify({ text, synthetic: true, url: "https://www.facebook.com/groups/1/posts/2",
    published: "2026-12-19T20:00:00Z" }, false, 50, undefined, now, "fbgroups");
  for (const text of ["SYNTHETIC Need serious speaking partner.", "SYNTHETIC Wanna a dedicated english speaking partner! i am beginner.",
    "SYNTHETIC Looking for a serious speaking partner. Current level band 6",
    "SYNTHETIC please suggest some free and good websites for writing task 1 and task 2 feedback!"])
    assert.equal(post(text).qualified, true, text);
  for (const text of ["SYNTHETIC Learn it today, use it today. Follow for daily English lessons https://x.invalid",
    "SYNTHETIC GREAT NEWS! ADMISSIONS ARE OPEN! IELTS band 7 guaranteed, limited seats",
    "SYNTHETIC Band 8 feels even better! Massage me to know which tool is best for IELTS preparation."])
    assert.equal(post(text).demand, false, text);
  // Outside the owner's groups the stricter rules still apply.
  assert.equal(classify({ text: "SYNTHETIC Need serious speaking partner.", synthetic: true }, false, 50, undefined, now, "bluesky").qualified, false);
});
