import assert from "node:assert/strict";
import { test } from "node:test";
import { checkResponse, ProviderHttpError } from "../src/http.ts";
import { enrich, readPage, readers } from "../src/reader.ts";

test("SYNTHETIC Retry-After accepts delay seconds and standard future dates without retaining headers", () => {
  const now = Date.UTC(2026, 11, 18);
  const future = new Date(now + 7200000);
  for (const header of ["7200", future.toUTCString()]) {
    for (const code of [429, 503]) {
      const error = new ProviderHttpError(code, header, now);
      assert.equal(error.message, "HTTP " + code);
      assert.deepEqual(error.retryAt, future);
    }
    assert.equal(new ProviderHttpError(403, header, now).retryAt, undefined);
  }
  for (const header of ["-1", "1.5", "0", "1e3", "9".repeat(25), "1/1/2099", "SYNTHETIC", new Date(now - 1).toUTCString()]) {
    const error = new ProviderHttpError(503, header, now);
    assert.equal(error.retryAt, undefined);
    assert.equal(JSON.stringify(error), '{"status":503}');
  }
  assert.throws(() => checkResponse(new Response("private", {status:503, headers:{"Retry-After":"3600"}})),
    (error: unknown) => error instanceof ProviderHttpError && !!error.retryAt && error.message === "HTTP 503");
});

function fixture() {
  const reservations: string[] = [];
  const db: any = { query: async (_: string, [name]: string[]) => {
    reservations.push(name);
    return { rows: [{calls:1}] };
  }};
  process.env.SYNTHETIC_READER = "1";
  const base = {name:"local", key:"SYNTHETIC_READER", cap:2};
  return {db, reservations, base};
}

test("SYNTHETIC origin denial never retries through another reader and throttling pauses that host", async () => {
  for (const status of [401, 402, 403, 407, 429, 451, 503]) {
    const {db, reservations, base} = fixture();
    const url = "https://synthetic-" + status + ".invalid/item";
    const list = [
      {...base, read:async () => { throw new ProviderHttpError(status, "7200"); }},
      {...base, name:"external", read:async () => "x".repeat(90)},
    ];
    assert.equal(await readPage(db, url, list), undefined);
    assert.equal(await readPage(db, url + "?token=synthetic", list), undefined);
    if (status === 429 || status === 503) await readPage(db, url + "/other", list);
    assert.deepEqual(reservations, ["local"]);
  }
  const {db, reservations, base} = fixture();
  await readPage(db, "https://synthetic.invalid", [
    {...base, read:async () => { throw Error("Private endpoint blocked"); }},
    {...base, name:"external", read:async () => "x".repeat(90)},
  ]);
  assert.deepEqual(reservations, ["local"]);
});

test("SYNTHETIC concurrent same-host throttling stops fallback even during reservation", async () => {
  for (const stage of ["local","quota"]) {
    const {db, reservations, base} = fixture();
    const host = "https://concurrent-" + stage + ".invalid";
    const limit = () => readPage(db, host + "/busy", [
      {...base, name:"busy", read:async () => { throw new ProviderHttpError(429); }},
    ]);
    const reserve = db.query;
    db.query = async (sql:string, params:string[]) => {
      if (stage === "quota" && params[0] === "remote") await limit();
      return reserve(sql, params);
    };
    let external = 0;
    await readPage(db, host + "/first", [
      {...base, read:async () => { if (stage === "local") await limit(); return ""; }},
      {...base, name:"remote", read:async () => { external++; return ""; }},
    ]);
    assert.equal(external, 0);
    assert.equal(reservations.includes("remote"), stage === "quota");
  }
});

test("SYNTHETIC readers share one budget and do not retry after abort", async t => {
  const {db, reservations, base} = fixture();
  const timer = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", () => timer.signal);
  const signals: AbortSignal[] = [];
  const list = [
    {...base, read:async (_url:string, signal:AbortSignal) => { signals.push(signal); throw Error("transient"); }},
    {...base, name:"second", read:async (_url:string, signal:AbortSignal) => {
      signals.push(signal); timer.abort(); return "x".repeat(90);
    }},
    {...base, name:"third", read:async () => "x".repeat(90)},
  ];
  assert.equal(await readPage(db, "https://synthetic.invalid/budget", list), undefined);
  assert.deepEqual(timeout.mock.calls.map(r => r.arguments), [[20_000]]);
  assert.equal(signals.length, 2);
  assert.ok(signals.every(s => s === timer.signal));
  assert.deepEqual(reservations, ["local","second"]);
});

test("SYNTHETIC reader service delay skips the busy service and preserves other readers", async t => {
  const {db, reservations, base} = fixture();
  const api = readers.find(r => r.name === "scrapfly")!;
  const calls = t.mock.method(globalThis, "fetch", async () => new Response(null, {status:429, headers:{"Retry-After":"7200"}}));
  const list = [{...base, name:"fixture-api", read:api.read}, {...base, name:"other", read:async () => "x".repeat(90)}];
  for (const id of [1, 2]) {
    assert.equal(await readPage(db, "https://synthetic.invalid/service/" + id, list), "x".repeat(90));
  }
  assert.equal(calls.mock.callCount(), 1);
  assert.deepEqual(reservations, ["fixture-api","fixture-api","other","other"]);
});

test("SYNTHETIC repeated page requests share work within one batch, preserving distinct snippets and IDs", async () => {
  const {db} = fixture();
  const urls: string[] = [];
  const items = [1,1,2,3].map((id,i) => ({
    text:"SYNTHETIC English request " + i, synthetic:true, url:"https://synthetic.invalid/post?id=" + id,
  }));
  await enrich(db, "duckduckgo", items, async (_db, url) => { urls.push(url); return "context " + url.at(-1); });
  assert.deepEqual(urls, [items[0].url, items[2].url]);
  assert.deepEqual(items.map(x => x.text), ["0 context 1", "1 context 1", "2 context 2", "3"].map(s => "SYNTHETIC English request " + s));
});
