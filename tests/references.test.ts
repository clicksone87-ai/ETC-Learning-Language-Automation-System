import assert from "node:assert/strict";
import { test } from "node:test";
import { ProviderHttpError } from "../src/http.ts";
import { referenceSearch, referenceSources } from "../src/references.ts";

const query = { phrase: "SYNTHETIC IELTS", lang: "en" };

test("SYNTHETIC GDELT limits news and excludes contacts, timestamps and unsafe URLs", async () => {
  const links = await referenceSearch("gdelt", query, async (url, headers, timeout, signal) => {
    assert.equal(url.origin, "https://api.gdeltproject.org");
    assert.equal(url.searchParams.get("query"), '"SYNTHETIC IELTS"');
    assert.equal(url.searchParams.get("timespan"), "14d");
    assert.equal(url.searchParams.get("maxrecords"), "5");
    assert.ok(signal && timeout === 12000 && headers?.["User-Agent"] && !headers.Authorization);
    const row = { title: "SYNTHETIC report", seendate: "20261218T220000Z", author: "learner@example.invalid" };
    return JSON.stringify({ articles: [
      { ...row, url: "https://news.example.org/item?token=synthetic#id" },
      { ...row, url: "https://news.example.org/item" },
      { ...row, url: "https://127.0.0.1/" },
      { ...row, url: "https://user:secret@example.org/" },
      { ...row, url: "javascript:alert(1)" },
      { ...row, url: "https://news.example.org/beyond-limit" },
    ] });
  });
  assert.deepEqual(links, [{ title: "SYNTHETIC report", url: "https://news.example.org/item" }]);
});

test("SYNTHETIC Wikipedia restricts searches to public articles in the chosen language", async () => {
  const links = await referenceSearch("wikipedia", { phrase: "aulas de inglês", lang: "pt-BR" }, async url => {
    assert.equal(url.hostname, "pt.wikipedia.org");
    assert.equal(url.searchParams.get("srsearch"), "aulas de inglês");
    assert.equal(url.searchParams.get("srnamespace"), "0");
    return JSON.stringify({ query: { search: [
      { ns: 0, pageid: 13, title: "SYNTHETIC", timestamp: "2026-12-19", snippet: "private" },
      { ns: 2, pageid: 14, title: "SYNTHETIC user" },
      { ns: 0, pageid: -1, title: "SYNTHETIC invalid" },
    ] } });
  });
  assert.deepEqual(links, [{ title: "SYNTHETIC", url: "https://pt.wikipedia.org/?curid=13" }]);
});

test("SYNTHETIC Archive requests metadata only and validates identifiers", async () => {
  const links = await referenceSearch("archive", query, async url => {
    assert.equal(url.origin, "https://archive.org");
    assert.deepEqual(url.searchParams.getAll("fl[]"), ["title", "identifier"]);
    return JSON.stringify({ response: { docs: [
      { title: "SYNTHETIC", identifier: "s-01", date: "2012-01-01" },
      { title: "SYNTHETIC", identifier: "../manage" },
      { title: "SYNTHETIC", identifier: ".." },
      { title: "<script>", identifier: "s-03" },
    ] } });
  });
  assert.deepEqual(links, [{ title: "SYNTHETIC", url: "https://archive.org/details/s-01" }]);
});

test("SYNTHETIC Common Crawl uses a bounded exact lookup, ignoring untrusted redirects and capture dates", async () => {
  const calls: URL[] = [];
  const links = await referenceSearch("commoncrawl", query, async url => {
    calls.push(url);
    assert.equal(url.origin, "https://index.commoncrawl.org");
    if (url.pathname === "/collinfo.json")
      return JSON.stringify([{ id: "CC-MAIN-2026-20", "cdx-api": "https://evil.invalid/" }]);
    assert.equal(url.pathname, "/CC-MAIN-2026-20-index");
    assert.equal(url.searchParams.get("url"), "ielts.org/");
    assert.equal(url.searchParams.get("limit"), "5");
    const record = { status: "200", mime: "text/html", timestamp: "20260101", filename: "private.warc" };
    return ["https://example.org/", "https://ielts.org/"].map(url => JSON.stringify({ ...record, url })).join("\n");
  });
  assert.equal(calls.length, 2);
  assert.deepEqual(links, [{ title: "IELTS", url: "https://ielts.org/" }]);
  await assert.rejects(referenceSearch("commoncrawl", query, async () =>
    JSON.stringify([{ id: "../outside" }])), /Unexpected resource/);
});

test("SYNTHETIC resources stop on throttling, reject unsafe topics and omit malformed provider text from errors", async () => {
  let calls = 0;
  for (const source of referenceSources) {
    const failure = new ProviderHttpError(429, "172800");
    await assert.rejects(referenceSearch(source, query, async () => { calls++; throw failure; }), e => e === failure);
    await assert.rejects(referenceSearch(source, query, async () => "SYNTHETIC secret"), { message: "Unexpected resource response" });
  }
  assert.equal(calls, 4);
  await assert.rejects(referenceSearch("wikipedia", query, async () =>
    JSON.stringify({ error: { code: "maxlag" } })), /HTTP 503/);
  for (const phrase of ["https://example.org", "user@example.org", "1 234 567 890", "x".repeat(101)]) {
    await assert.rejects(referenceSearch("gdelt", { ...query, phrase }, async () => { calls++; return ""; }), /public resource topic/);
  }
  assert.equal(calls, 4);
});
