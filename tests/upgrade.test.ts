import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { one, pool, rows } from "../src/db.ts";

test("SYNTHETIC upgrade from 010 preserves evidence, drafts and explicit decisions", async () => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  const d = await pool.connect();
  try {
    assert.equal((await one(d, "select current_database() db")).db, "etc_test");
    await d.query("begin");
    await d.query("create schema synthetic_upgrade");
    await d.query("set local search_path=synthetic_upgrade, public");
    const names = readdirSync("migrations").filter(name => name.endsWith(".sql")).sort();
    const apply = async (name: string) => d.query(readFileSync("migrations/" + name, "utf8"));
    for (const name of names.filter(n => n <= "010.sql")) await apply(name);
    await d.query(`
      insert into duplicate_clusters(digest,normalized) values('syn','synthetic test');
      insert into opportunities(cluster,source,lang,service,qualified,stage,synthetic,review_status)
        values(1,'manual','en','professional',true,'Approved',true,'Reviewed');
      insert into discovery_runs(source,results,synthetic,sample_count) values('manual',1,true,1);
      insert into raw_events(run,source,body,digest,opportunity)
        values(1,'manual','SYNTHETIC. I need English lessons for work','syn',1);
      insert into classifications(opportunity,intent) values(1,'Demand');
      insert into lead_scores(opportunity,score) values(1,80);
      insert into contact_channels(opportunity,channel,contact_ref)
        values(1,'Email','synthetic@example.invalid'),(1,'Social','https://instagram.com/synthetic'),
          (1,'WhatsApp','12025550123');
      insert into contact_permissions(channel_id,status,evidence) values
        (1,'Granted','SYNTHETIC explicit permission'),
        (2,'Granted','Posted publicly by the person in this request'),
        (3,'Granted','SYNTHETIC explicit permission');
      insert into suppression_list values(encode(sha256(convert_to('+12025550123','UTF8')),'hex'));
      insert into communication_drafts(opportunity,channel_id,kind,subject,body,status)
        values(1,1,'Medium','SYNTHETIC','SYNTHETIC previously approved','Approved');
      insert into api_usage values('jina',current_date,17),('search:apifyfb',current_date,2),
        ('search:apifyx',current_date,3);
    `);
    await d.query(`insert into duplicate_clusters(digest,normalized) values('syn2','synthetic legacy channels');
      insert into opportunities(cluster,source,lang,synthetic,qualified) values(2,'manual','en',true,true);
      insert into contact_channels(opportunity,channel,contact_ref)
        values(2,'Email','one@fixture.invalid,two@fixture.invalid'),(2,'Social','https://ig.me/m/syn_legacy');
      insert into contact_permissions(channel_id,status,evidence) values
        (4,'Granted','SYNTHETIC legacy address'),(5,'Granted','SYNTHETIC legacy profile');
      insert into suppression_list values(encode(sha256(convert_to('https://www.instagram.com/syn_legacy/','UTF8')),'hex'))`);
    for (const name of names.filter(n => n > "010.sql")) await apply(name);
    const freshness = await one(d, `select
      evidence_fresh('search','https://m.facebook.com/post',null,now(),now()) undated,
      evidence_fresh('google','https://reddit.com/post',now()-interval '168h',now(),now()) exact,
      evidence_fresh('exa','https://www.threads.net/post',now()-interval '168h 1s',now(),now()) stale,
      evidence_fresh('tavily','https://example.org/post',now()-interval '14 days',now(),now()) web,
      evidence_fresh('search','https://youtu.be/fixture',now(),now(),now()) excluded`);
    assert.deepEqual(freshness,{ undated:false, exact:true, stale:false, web:true, excluded:false });
    const lead = await one(d,`select l.qualified,l.contactable,l.stage,l.body,o.demand_confirmed_at
        from leads l join opportunities o on o.id=l.id where l.id=1`);
    assert.deepEqual(lead, {
      qualified: true, contactable: true, stage: "Approved",
      body:"SYNTHETIC. I need English lessons for work", demand_confirmed_at: null,
    });
    assert.deepEqual(await rows(d,"select channel,allowed,needs_permission from channels order by id"), [
      { channel:"Email", allowed:true, needs_permission:false },
      { channel:"Social", allowed:false, needs_permission:true },
      { channel:"WhatsApp", allowed:false, needs_permission:false },
      { channel:"Email", allowed:false, needs_permission:false },
      { channel:"Social", allowed:false, needs_permission:false },
    ]);
    for (const ref of ["https://x.com/./syn_old","https://t.me/%2e/syn_old","https://reddit.com/u/syn_legacy/extra"]) {
      await d.query("update contact_channels set contact_ref=$1 where id=5",[ref]);
      assert.equal((await one(d,"select allowed from channels where id=5")).allowed,false);
    }
    await d.query("update contact_channels set contact_ref='https://x.com/syn_new' where id=5");
    assert.equal((await one(d,"select allowed from channels where id=5")).allowed,true);
    assert.deepEqual(await one(d,"select body,status from communication_drafts where id=1"),
      {body:"SYNTHETIC previously approved",status:"Approved"});
    assert.equal((await one(d,"select calls from api_usage where provider='lifetime:jina'")).calls,17);
    assert.equal((await one(d,"select calls from api_usage where provider='apify:cents'")).calls,50);
    assert.equal((await one(d,"select fetched from discovery_runs where id=1")).fetched,null);
  } finally {
    await d.query("rollback");
    d.release();
    await pool.end();
  }
});
