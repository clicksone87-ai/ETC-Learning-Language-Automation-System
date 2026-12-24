import assert from "node:assert/strict";
import { test } from "node:test";
import { migrate, one, pool } from "../src/db.ts";

test("SYNTHETIC opt-outs survive channel retention across ELL and Facebook URLs only for the same identity", async t => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  const d = await pool.connect();
  t.after(async () => {
    try { await d.query("rollback"); } finally { d.release(); await pool.end(); }
  });
  await d.query("begin");
  assert.equal((await one(d, "select current_database() db")).db, "etc_test");
  const channel = async (ref: string) => (await one(d,
    "insert into contact_channels(channel,contact_ref) values('Social',$1) returning id", [ref])).id;
  const suppress = (ref: string) => d.query(
    "insert into suppression_list(fingerprint) values(contact_hash($1)) on conflict do nothing", [ref]);
  const blocked = async (ref: string) => (await one(d, "select contact_suppressed($1) blocked", [ref])).blocked;
  const ell = "https://ell.stackexchange.com/users/88001122";
  const group = "https://facebook.com/groups/synthetic/posts/991144";
  for (const [original, alias, unrelated] of [
    [ell + "/synthetic-old/", ell + "/synthetic-new", ell + "0/synthetic-old"],
    ["https://www.facebook.com/Synthetic.Learner/", "https://m.me/synthetic.learner", "https://fb.com/syntheticlearner"],
    ["https://facebook.com/profile.php?id=88007755", "https://fb.com/88007755", "https://m.me/88007756"],
    ["https://m.facebook.com/groups/synthetic/permalink/991144/?ref=synthetic", group, group + "?comment_id=22"],
  ]) {
    const id = await channel(original);
    const other = await channel(alias);
    await d.query("insert into contact_permissions(channel_id,status,evidence) values($1,'Granted','SYNTHETIC')", [id]);
    assert.equal((await one(d, "select allowed from channels where id=$1", [other])).allowed, false);
    await suppress(original);
    assert.equal(await blocked(alias), true, alias);
    await d.query("delete from contact_channels where id=$1", [id]);
    assert.equal(await blocked(alias), true, alias);
    assert.equal(await blocked(unrelated), false, unrelated);
    assert.equal((await one(d, "select needs_permission from channels where id=$1", [other])).needs_permission, false);
  }
  assert.equal(await blocked(ell), true);
  assert.equal(await blocked("https://stackexchange.com/users/88001122/synthetic-old"), false);
  assert.equal(await blocked("https://m.me/88007755"), true);
  assert.equal(await blocked(group + "?comment_id=22&reply_comment_id=3"), false);
  const comment = "https://facebook.com/groups/synthetic/posts/78901?comment_id=";
  await suppress(comment + "12");
  assert.equal(await blocked(comment + "34"), false);
  assert.equal(await blocked("https://facebook.com/groups/synthetic/posts/78901"), false);
  // A surviving hash alone proves only directly enumerable aliases.
  await suppress("https://www.fb.com/syntheticother/");
  assert.equal(await blocked("https://m.me/SyntheticOther"), true);
  await suppress("https://ell.stackexchange.com/users/771133/unknown-slug");
  assert.equal(await blocked("https://ell.stackexchange.com/users/771133/changed"), false);
});
