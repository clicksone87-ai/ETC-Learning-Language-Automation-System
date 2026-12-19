// SYNTHETIC company prospect fixtures. Every site, place and address below is
// invented and uses the reserved .invalid domain. No network is used.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate, pool, tx, one, rows, enqueue } from "../src/db.ts";
import { execute } from "../src/worker.ts";
import { action } from "../src/workflow.ts";
import { publicEndpoint } from "../src/adapters.ts";
import {
  cleanName, companiesJob, contactLink, countryName, extractEmails, guardedGet, pickEmail, places,
  robotsAllows, website, type Net, type Page,
} from "../src/companies.ts";

const never: Net["hop"] = async () => { throw Error("hop must not run"); };
const synthetic = (sites: Record<string, Partial<Page> & { location?: string }>, elements: any[]): Net => ({
  // IP literals go through the real public-address guard; synthetic names resolve to a documentation address.
  endpoint: async (u, signal) => /^[\d.]+$|^\[/.test(u.hostname) ? publicEndpoint(u, signal) : (assert.equal(u.protocol, "https:"), "192.0.2.10"),
  hop: async (u) => {
    const page = sites[u.host + u.pathname];
    return page ? { status: 200, type: "text/html", body: "", url: u.href, ...page } : { status: 404, type: "text/html", body: "", url: u.href };
  },
  overpass: async () => elements,
});
const place = (id: number, name: string, site: string, extra: Record<string, string> = {}) =>
  ({ type: "node", id, tags: { name, website: site, ...extra } });

test("SYNTHETIC email extraction prefers published role addresses on the company domain", () => {
  const html = `<a href="mailto:Info@Hotel-A.invalid?subject=x">Write</a> <img src="logo@2x.png">
    <p>noreply@hotel-a.invalid · maria.lopez@gmail.invalid · reservas&#64;hotel-a.invalid</p>
    <script>var x="hidden@hotel-a.invalid"</script><a href="/cdn-cgi/l/email-protection#abc">[email protected]</a>`;
  assert.deepEqual(extractEmails(html), ["info@hotel-a.invalid", "maria.lopez@gmail.invalid", "reservas@hotel-a.invalid"]);
  assert.equal(pickEmail(extractEmails(html), ["hotel-a.invalid"])?.email, "info@hotel-a.invalid");
  assert.equal(pickEmail(["ana.perez@gmail.invalid"], ["shop.invalid"]), undefined, "personal address elsewhere is never used");
  assert.equal(pickEmail(["contacto.hotel@gmail.invalid"], ["shop.invalid"])?.role, true);
  assert.equal(pickEmail(["ceo@shop.invalid", "info@shop.invalid"], ["www.shop.invalid", "shop.invalid"])?.email, "info@shop.invalid");
  assert.equal(contactLink('<a href="/about">About</a><a href="https://shop.invalid/contacto">Contacto</a><a href="https://other.invalid/contact">x</a>',
    "https://shop.invalid/"), "https://shop.invalid/contacto");
  assert.equal(robotsAllows("User-agent: *\nDisallow: /", "/"), false);
  assert.equal(robotsAllows("User-agent: googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/contact", "/private/contact"), true);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /*.php$", "/contact.php"), false);
  assert.equal(cleanName("Mega Discount Tours"), undefined);
  assert.equal(cleanName("Café <b>Lisboa</b> [Hotel]"), "Café b Lisboa b Hotel");
  for (const bad of ["http://10.0.0.1", "https://192.168.0.4/", "https://facebook.com/hotel", "https://wa.me/123", "https://x.invalid:8443/"])
    assert.equal(website(bad), undefined, bad);
  assert.deepEqual(website("http://www.Hotel-A.invalid/en"), { url: "https://www.hotel-a.invalid/en", domain: "hotel-a.invalid" });
});

test("SYNTHETIC SSRF guard refuses private, local, plain-HTTP and redirected targets", async () => {
  const signal = AbortSignal.timeout(5000);
  const guard = { endpoint: publicEndpoint, hop: never };
  for (const [url, error] of [["https://127.0.0.1/", /Private endpoint blocked/], ["https://10.1.2.3/", /Private endpoint blocked/],
    ["https://169.254.169.254/latest", /Private endpoint blocked/], ["https://100.64.0.1/", /Private endpoint blocked/],
    ["https://[::1]/", /Invalid endpoint/], ["https://localhost/", /Invalid endpoint/], ["http://1.1.1.1/", /Invalid endpoint/],
    ["https://1.1.1.1:8443/", /Invalid endpoint/], ["https://user:pw@1.1.1.1/", /Invalid endpoint/]] as const)
    await assert.rejects(guardedGet(new URL(url), signal, guard), error, url);
  let hops = 0;
  const redirect = (location: string) => ({ endpoint: publicEndpoint, hop: async (u: URL) => {
    hops++;
    return { status: 302, type: "text/html", body: "", url: u.href, location };
  } });
  await assert.rejects(guardedGet(new URL("https://1.1.1.1/"), signal, redirect("https://192.168.1.1/admin")), /Private endpoint blocked/);
  await assert.rejects(guardedGet(new URL("https://1.1.1.1/"), signal, redirect("http://1.1.1.1/")), /Invalid endpoint/);
  assert.equal(hops, 2, "the private and downgraded hops were never requested");
  await assert.rejects(guardedGet(new URL("https://1.1.1.1/"), signal, redirect("/again")), /Too many redirects/);
});

test("SYNTHETIC company lane: dedup, suppression, one lead and one draft under duplicate and concurrent jobs", async (t) => {
  assert.equal(new URL(process.env.DATABASE_URL!).pathname, "/etc_test");
  await migrate();
  t.after(() => pool.end());
  await pool.query("delete from worker_jobs where state in ('ready','running')");
  await pool.query("delete from duplicate_clusters where id in (select o.cluster from opportunities o where o.source='companies' and o.synthetic)");
  await pool.query("delete from company_prospects where synthetic");
  await pool.query("delete from company_areas");
  // Rerunnable: drop only this file's synthetic fingerprints from an earlier run.
  await pool.query(`delete from suppression_list where fingerprint in (select contact_hash(x) from unnest($1::text[]) x)`,
    [["info@hotel-a.invalid", "reservas@agency-b.invalid", "+351252308000", ...Array.from({ length: 6 }, (_, i) => `contact@logistics-${i}.invalid`)]]);
  await pool.query("insert into suppression_list select contact_hash('hr@suppressed-e.invalid') on conflict do nothing");
  const sites = {
    "robots.invalid/robots.txt": { type: "text/plain", body: "User-agent: *\nDisallow: /" },
    "hotel-a.invalid/": { body: '<a href="mailto:info@hotel-a.invalid">Mail</a> maria.lopez@gmail.invalid' },
    "agency-b.invalid/": { body: '<a href="/contacto">Contacto</a>' },
    "agency-b.invalid/contacto": { body: "<p>reservas&#64;agency-b.invalid</p>" },
    "robots.invalid/": { body: "info@robots.invalid" },
    "dup-d.invalid/": { body: "info@hotel-a.invalid" },
    "suppressed-e.invalid/": { body: "hr@suppressed-e.invalid" },
    "personal-f.invalid/": { body: "ana.perez@gmail.invalid" },
    "private-g.invalid/": { status: 301, location: "https://10.0.0.8/" },
  };
  const first = [
    place(1, "SYNTHETIC Hotel A", "https://hotel-a.invalid/", { phone: "+351 252 308 000" }),
    place(2, "SYNTHETIC Agency B", "agency-b.invalid"),
    place(3, "SYNTHETIC Robots C", "https://robots.invalid/"),
    place(4, "SYNTHETIC Dup D", "https://dup-d.invalid/"),
    place(5, "SYNTHETIC Suppressed E", "https://suppressed-e.invalid/"),
    place(6, "SYNTHETIC Personal F", "https://personal-f.invalid/"),
    place(7, "SYNTHETIC Private G", "https://private-g.invalid/"),
    place(8, "SYNTHETIC Social H", "https://facebook.com/social-h"),
    place(9, "SYNTHETIC Hotel A duplicate place", "https://www.hotel-a.invalid/rooms"),
  ];
  assert.equal(places(first, "PT", "hotel").length, 7, "platform and duplicate-domain places are dropped");
  const net = synthetic(sites, first);
  const counts = await tx(d => companiesJob(d, net, true, 10_000));
  assert.equal(counts.checked, 7);
  const status = Object.fromEntries((await rows(pool, "select domain,status from company_prospects where synthetic")).map(r => [r.domain, r.status]));
  assert.equal(status["agency-b.invalid"], "prospect");
  assert.deepEqual([status["hotel-a.invalid"], status["dup-d.invalid"]].sort(), ["duplicate", "prospect"], "one address, one company");
  assert.equal(status["robots.invalid"], "robots");
  assert.equal(status["suppressed-e.invalid"], "suppressed");
  assert.equal(status["personal-f.invalid"], "no_email");
  assert.equal(status["private-g.invalid"], "unreachable");
  const leads = async () => (await one(pool, "select count(*)::int n from opportunities where source='companies' and synthetic")).n;
  assert.equal(await leads(), 2);
  assert.equal((await one(pool, "select count(*)::int n from contact_channels where contact_ref in ('hr@suppressed-e.invalid','ana.perez@gmail.invalid')")).n, 0);
  assert.equal((await one(pool, "select count(*)::int n from contact_channels where contact_ref='info@hotel-a.invalid'")).n, 1);

  // A repeated job re-collects the same places and finds nothing new.
  await tx(d => companiesJob(d, net, true, 10_000));
  assert.equal(await leads(), 2);

  // Two concurrent jobs over a fresh area: each domain becomes exactly one lead.
  const second = Array.from({ length: 6 }, (_, i) => place(20 + i, "SYNTHETIC Logistics " + i, `https://logistics-${i}.invalid/`));
  const busy = synthetic(Object.fromEntries(second.map((_, i) => [`logistics-${i}.invalid/`, { body: `<a href="mailto:contact@logistics-${i}.invalid">Mail</a>` }])), second);
  await Promise.all([tx(d => companiesJob(d, busy, true, 10_000)), tx(d => companiesJob(d, busy, true, 10_000))]);
  assert.equal(await leads(), 8);
  assert.equal((await one(pool, "select count(*)::int n from company_prospects where domain like 'logistics-%' and status='prospect'")).n, 6);

  const lead = await one(pool, `select o.id,h.id channel,p.name,p.country from company_prospects p join opportunities o on o.id=p.opportunity
    join channels h on h.opportunity=o.id and h.channel='Email' where p.domain='agency-b.invalid'`);
  const view = await one(pool, "select qualified,contactable,intent,service from leads where id=$1", [lead.id]);
  assert.deepEqual(view, { qualified: true, contactable: true, intent: "Demand", service: "corporate" });
  const jobs = async () => (await one(pool, "select count(*)::int n from worker_jobs where queue='writing' and payload->>'channelId'=$1", [String(lead.channel)])).n;
  assert.equal(await jobs(), 1);
  assert.equal(await tx(d => enqueue(d, "writing", { lead: lead.id, channelId: lead.channel, kind: "Medium" }, "auto:" + lead.channel, 2)), undefined);
  for (let i = 0; i < 20 && (await execute()); i++) {}
  for (let i = 0; i < 3; i++) await execute();
  const drafts = await rows(pool, "select id,provider,subject,body,status from communication_drafts where channel_id=$1", [lead.channel]);
  assert.equal(drafts.length, 1, "one draft per company address");
  assert.equal(drafts[0].provider, "rules");
  assert.equal(drafts[0].subject, "SYNTHETIC Agency B: practical English training for your staff");
  assert.match(drafts[0].body, new RegExp("^Hello SYNTHETIC Agency B team, while looking at .+ in " + countryName(lead.country) + ", I came across SYNTHETIC Agency B"));
  assert.match(drafts[0].body, /Evolving the Conversation offers corporate English programs\./);
  assert.doesNotMatch(drafts[0].body, /https?:|@/);

  // Suppression after discovery revokes the draft and blocks review and redrafting.
  await tx(d => action(d, { action: "stage", id: lead.id, stage: "Suppressed" }));
  assert.equal((await one(pool, "select status from communication_drafts where id=$1", [drafts[0].id])).status, "Revoked");
  await assert.rejects(tx(d => action(d, { action: "decision", draft: drafts[0].id, decision: "Approved", body: drafts[0].body })),
    /Permission, service or draft changed/);
  await assert.rejects(tx(d => action(d, { action: "draft", lead: lead.id, channelId: lead.channel, kind: "Medium" })),
    /A genuine request, active service and a contact/);
  const hotel = await one(pool, "select o.id,h.id channel from company_prospects p join opportunities o on o.id=p.opportunity join channels h on h.opportunity=o.id and h.channel='Email' where p.status='prospect' and p.domain in ('hotel-a.invalid','dup-d.invalid')");
  await pool.query("insert into suppression_list select contact_hash('info@hotel-a.invalid') on conflict do nothing");
  assert.equal((await one(pool, "select allowed from channels where id=$1", [hotel.channel])).allowed, false);
  assert.equal((await one(pool, "select contactable from leads where id=$1", [hotel.id])).contactable, false);

  // A deleted lead keeps its domain record, so it is never prospected again.
  await tx(d => action(d, { action: "delete", id: lead.id }));
  await pool.query("update company_areas set collected=now()-interval '90 days'");
  await tx(d => companiesJob(d, net, true, 10_000));
  assert.equal((await one(pool, "select count(*)::int n from opportunities o join raw_events r on r.opportunity=o.id where o.source='companies' and r.url like '%agency-b.invalid%'")).n, 0);
  assert.equal((await one(pool, "select status from company_prospects where domain='agency-b.invalid'")).status, "prospect");

  // A busy server is recorded and leaves the area for the next batch.
  const backedOff = "select count(*)::int n from company_areas where collected between now()-interval '54 days' and now()-interval '52 days'";
  await tx(d => companiesJob(d, { ...net, overpass: async () => { throw Error("HTTP 504"); } }, true, 10_000));
  assert.equal((await one(pool, "select failure from discovery_runs where source='companies' order by id desc limit 1")).failure, "HTTP 504");
  assert.equal((await one(pool, backedOff)).n, 0);
  // Any other failure is recorded, backs that area off for a week and does not fail the job.
  await tx(d => companiesJob(d, { ...net, overpass: async () => { throw Error("HTTP 400"); } }, true, 10_000));
  assert.equal((await one(pool, "select failure from discovery_runs where source='companies' order by id desc limit 1")).failure, "HTTP 400");
  assert.equal((await one(pool, backedOff)).n, 1);
});
