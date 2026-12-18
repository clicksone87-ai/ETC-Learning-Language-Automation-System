import { test } from "node:test";
import assert from "node:assert/strict";
import { render } from "../src/catalogue.ts";

const destinations = [
  "https://www.findtutors.co.uk/efl-students/",
  "https://www.gumtree.com/business-services/tuition-lessons/language-services/english-classes",
  "https://www.superprof.co.uk/tutor/",
  "https://www.tusclasesparticulares.com/alumnos/ingles.aspx",
  "https://www.voscours.fr/eleves/anglais",
  "https://www.expat.com/en/classifieds/middle-east/saudi-arabia/language-classes.html",
  "https://www.apprentus.com/en/how-to-become-a-tutor-teacher",
];

function directory(page: string) {
  const nav = page.match(/<nav aria-labelledby="boards">[\s\S]*?<\/nav>/)?.[0];
  assert.ok(nav);
  return nav;
}

test("SYNTHETIC directory exposes only the seven fixed public HTTPS destinations", t => {
  const requests = t.mock.method(globalThis, "fetch", async () => { throw Error("Unexpected request"); });
  const page = render({});
  const nav = directory(page);
  assert.ok(page.indexOf(nav) < page.indexOf("<section>"));
  assert.equal((nav.match(/<a /g) ?? []).length, destinations.length);
  const links = [...nav.matchAll(/<a rel="noopener noreferrer" href="([^"]+)">/g)];
  assert.deepEqual(links.map(m => m[1]), destinations);
  for (const [, href] of links) {
    const link = new URL(href);
    assert.equal(link.protocol, "https:");
    assert.equal(link.username + link.password + link.port + link.search + link.hash, "");
  }
  assert.doesNotMatch(nav, /<(?:iframe|img|script|form|link)\b|mailto:|tel:/i);
  assert.equal(requests.mock.callCount(), 0);
});

test("SYNTHETIC feed data cannot replace board links, expose arbitrary fields or inject markup", () => {
  const record = {
    status: "Updated", next: 0, links: [{title:'</nav><script>fake()</script>',url:"https://fixture.invalid/"}],
  };
  const sample = { boards: [{title:"private@fixture.invalid",url:"https://private.invalid/"}], gdelt:record };
  const page = render(sample);
  assert.equal(directory(page), directory(render({})));
  assert.doesNotMatch(page, /private@fixture|private\.invalid|<script>/);
  assert.match(page, /&lt;script&gt;/);
});
