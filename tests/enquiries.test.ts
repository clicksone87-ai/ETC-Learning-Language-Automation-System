import assert from "node:assert/strict";
import {test} from "node:test";
import {prepareEnquiries} from "../scripts/enquiries.ts";
import {action} from "../src/workflow.ts";
import {one,migrate,pool,tx} from "../src/db.ts";
import {parseCSV} from "../src/adapters.ts";

const header="submission_id,submitted_at,request,reply_channel,reply_to,reply_consent";
const date=new Date(Date.now()-60000).toISOString();
const email="SYNTHETIC1,"+date+',"I need an English teacher for client meetings, presentations and training.",Email,interest@fixture.invalid,yes';
const phone="SYNTHETIC2,"+date+",Necesito clases de inglés para mi trabajo,WhatsApp,+14155552671,yes";

test("SYNTHETIC website export validates date, channel and positive consent without exposing contact data",()=>{
  const row=(n:number)=>email.replace("SYNTHETIC1","SYNTHETIC"+n).replace("interest@","interest"+n+"@");
  const {csv,report}=prepareEnquiries([header,email,phone,phone,row(3).replace(",yes",",no"),
    row(4).replace("I need","Do not contact me. I need"),row(5).replace(date,"2020-01-01T01:00:00Z"),
    row(6).replace(date,"2099-01-01T01:00:00Z"),row(7).replace("I need","Email second@fixture.invalid. I need"),
    row(8).replace("Email","WhatsApp")].join("\n"),true);
  assert.deepEqual(report.skipped,{noPermission:2,expired:1,invalid:1,otherContacts:2,duplicate:1,conflicting:0});
  assert.equal(report.eligibleForImport,2);
  assert.doesNotMatch(JSON.stringify(report),/@|1415555/);
  assert.equal(parseCSV(csv).length,2);
  assert.equal(prepareEnquiries(header+"\n"+email).report.eligibleForImport,0);
  assert.throws(()=>prepareEnquiries("unexpected\nrow"));
});

test("SYNTHETIC declined or conflicting submissions cannot be overridden by file order",()=>{
  for(const conflict of [email.replace(",yes",",no"),email.replace("interest@","someoneelse@"),
    email.replace("I need","Do not email me. I need"),
    email.replace("SYNTHETIC1","SYNTHETIC8").replace(",yes",",no")]){
    for(const rows of [[email,conflict],[conflict,email]])
      assert.equal(prepareEnquiries([header,...rows].join("\n"),true).report.eligibleForImport,0);
  }
});

test("SYNTHETIC first-party requests go through existing eligibility, repeat protection and local writing queue",async t=>{
  assert.equal(new URL(process.env.DATABASE_URL!).pathname,"/etc_test");
  await migrate();
  t.after(()=>pool.end());
  const {csv}=prepareEnquiries(header+"\n"+email,true);
  await assert.rejects(tx(async d=>{
    const load=()=>action(d,{action:"import",source:"owned",csv});
    const first=await load();
    assert.equal(first.qualified,1);
    assert.equal((await load()).duplicates,1);
    const count=await one(d,`select count(*)::int jobs from worker_jobs where queue='writing' and payload->>'lead'=$1`,[String(first.id)]);
    assert.equal(count.jobs,1);
    assert.equal((await one(d,"select count(*)::int n from worker_jobs where queue='gmail' and payload->>'lead'=$1",[String(first.id)])).n,0);
    throw Error("SYNTHETIC rollback");
  }),/SYNTHETIC rollback/);
});
