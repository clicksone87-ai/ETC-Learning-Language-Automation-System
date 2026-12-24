import { test, expect } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { randomUUID } from "node:crypto";
const axe = async (page: any) => {
  const r = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  console.log("Accessibility", JSON.stringify(r.violations.map((x: any) => [x.id, x.nodes.slice(0, 2).map((y: any) => y.target)])));
  expect.soft(r.violations.length).toBe(0);
};
test("dashboard tabs, SYNTHETIC lead contact flow and accessibility", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /People asking to learn English/ })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Daily qualified lead target" })).toHaveAttribute("max", "250");
  await expect(page.getByText("Leads by source")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Detected post languages/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Countries represented/ })).toBeVisible();
  await expect(page.locator(".updates")).toContainText("Live");
  for (const [width, height] of [
    [1440, 960],
    [820, 1120],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1000);
    await expect(page).toHaveScreenshot("overview-" + width + ".png", {
      fullPage: true,
      mask: [page.locator(".status"), page.locator(".col small"), page.locator(".updates time")],
    });
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await axe(page);
  await page.locator(".updates button").click();
  await expect(page.getByText("Dashboard updated")).toBeVisible();
  const status = page.getByRole("button", { name: "Source health and AI quotas" });
  await status.click();
  const usage = page.getByRole("dialog");
  await expect(usage.getByRole("heading", { name: "AI quotas", exact: true })).toBeVisible();
  await expect(usage.getByText(/Reviewers confirmed 0 of 0/)).toBeVisible();
  await expect(usage.getByText("gemini", { exact: true })).toBeVisible();
  await expect(usage.getByText("Tokens / day")).toHaveCount(4);
  await expect(usage.getByRole("heading", { name: "Source health", exact: true })).toBeVisible();
  await expect(usage.getByText(/Threads user token with keyword search permission/)).toBeVisible();
  await expect(usage.getByText(/dedicated bot to one approved chat/)).toBeVisible();
  await expect(usage.getByText(/Reddit app approved/)).toBeVisible();
  await usage.getByRole("button", { name: "Refresh" }).click();
  await expect(usage.getByText("openrouter", { exact: true })).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  expect(await usage.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({path:".work/operations-phone.png"});
  await axe(page);
  await page.keyboard.press("Escape");
  await expect(status).toBeFocused();
  await page.setViewportSize({width:1440,height:960});
  const nonce = randomUUID().slice(0, 8);
  const published = new Date(Date.now() - 3 * 3600000).toISOString();
  const seed = await page.request.post("/api/action", {
    headers: { "X-ETC": "1" },
    data: {
      action: "import",
      source: "manual",
      item: {
        text: `SYNTHETIC ${nonce}: I need an English teacher to prepare for job interviews. WhatsApp +52 55 1234 5678, email ana.${nonce}@mail.mx, Instagram https://instagram.com/ana_${nonce}`,
        synthetic: true,
        published,
        url: "https://example.org/" + nonce,
      },
    },
  });
  expect(seed.ok()).toBe(true);
  await expect
    .poll(async () => {
      const rows = await (await page.request.get("/api/list?tab=whatsapp")).json();
      return rows.find((r: any) => r.body.includes(nonce))?.channels.every((c: any) => c.draft);
    }, { timeout: 20000 })
    .toBe(true);
  await page.goto("/#whatsapp");
  const row = page.locator(".row", { hasText: nonce });
  await expect(row).toBeVisible();
  await expect(row.locator(".contact.WhatsApp")).toContainText("+525512345678");
  await expect(row.getByText("SYNTHETIC", { exact: true })).toBeVisible();
  await row.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(drawer.getByRole("button", { name: "Delete" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(drawer.getByRole("button", { name: "Close" })).toBeFocused();
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(drawer.getByText(/Explicit request/)).toBeVisible();
  await expect(drawer.locator("time")).toHaveAttribute("datetime", published);
  await expect(drawer.getByRole("textbox")).toHaveCount(3);
  await expect(drawer.locator(".reach.Social")).toContainText("ana_" + nonce);
  await expect(drawer.getByRole("button", { name: "Not contacted" })).toHaveAttribute("aria-pressed", "true");
  for (const [width, height] of [[390, 844], [820, 1120], [1440, 960]]) {
    await page.setViewportSize({ width, height });
    expect(await drawer.locator(".drawer-body").evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
  await page.waitForTimeout(600);
  await page.screenshot({ path: ".work/drawer.png" });
  await axe(page);
  const wa = drawer.locator(".reach.WhatsApp");
  const correction = "SYNTHETIC reviewed local message " + nonce;
  await wa.getByRole("textbox").fill(correction);
  await wa.getByRole("button", { name: "Approve draft" }).click();
  await expect(wa.locator("p.msg")).toContainText(correction);
  await drawer.getByRole("button", { name: "Confirm learner request" }).click();
  await expect(drawer.getByText("Request confirmed by reviewer")).toBeVisible();
  await expect(wa.locator("p.msg")).toContainText(correction);
  await expect(wa.getByRole("link")).toHaveCount(0);
  await drawer.locator(".reach.Social").getByRole("button", { name: "Reject draft" }).click();
  await expect(drawer.locator(".reach.Social")).toContainText(/rejected|No draft/i);
  await drawer.getByRole("button", { name: "Close" }).focus();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(row).toBeFocused();
  await page.goto("/#dm");
  await expect(row.locator(".contact.Social")).toContainText("ana_" + nonce);
  await page.goto("/#email");
  await expect(page.locator(".note")).toContainText("Gmail is not connected");
  await expect(page.locator(".row", { hasText: nonce })).toBeVisible();
  await page.screenshot({ path: ".work/email-tab.png", fullPage: true });
  await page.locator(".row", { hasText: nonce }).click();
  await expect(drawer.locator(".reach.Email .state")).toContainText("Awaiting review");
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await page.getByRole("button", { name: "Contacted", exact: true }).click();
  await expect(page.locator(".row", { hasText: nonce })).toHaveCount(0);
  await page.locator('.tabs a[href="#contacted"]').click();
  await page.locator(".row", { hasText: nonce }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".row", { hasText: nonce }).getByText("Removed")).toBeVisible();
  await page.screenshot({ path: ".work/contacted-tab.png", fullPage: true });
  await row.click();
  await expect(drawer.getByRole("button", { name: "Not contacted" })).toBeDisabled();
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(drawer.locator(".msg")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.locator('.tabs a[href="#whatsapp"]').click();
  await expect(page.locator(".row", { hasText: nonce })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("SYNTHETIC reconnect, duplicate search, service review and false positive", async ({ page }) => {
  // An HTTP failure closes EventSource. A subsequent connection must fetch events it missed.
  await page.route("**/api/live", (route) => route.fulfill({ status: 503 }), { times: 1 });
  await page.goto("/#leads");
  await expect(page.getByText(/Live updates interrupted/)).toBeVisible();
  const nonce = randomUUID().slice(0, 8);
  const data = {
    action: "import", source: "manual",
    item: { text: "SYNTHETIC " + nonce + ". I need an English teacher. " + "z".repeat(140), synthetic: true },
  };
  for (const duplicates of [0, 1]) {
    const result = await page.request.post("/api/action", { headers: { "X-ETC": "1" }, data });
    expect(result.ok()).toBe(true);
    expect((await result.json()).duplicates).toBe(duplicates);
  }
  await expect(page.getByText(/Live updates interrupted/)).toHaveCount(0);
  const row = page.locator(".row", { hasText: nonce });
  await expect(row).toHaveCount(1);
  // Keep the service-assignment branch covered now that general learners get a default.
  const [learner] = await (await page.request.get("/api/list?tab=leads&q=" + nonce)).json();
  expect(learner.service).toBe("general");
  const reset = await page.request.post("/api/action", {
    headers: { "X-ETC": "1" },
    data: { action: "review", lead: learner.id, qualified: true, service: null },
  });
  expect(reset.ok()).toBe(true);
  const search = page.getByRole("searchbox");
  await search.fill("nothing-matches-" + nonce);
  await expect(page.getByText("No leads match your search.")).toBeVisible();
  await page.route("**/api/list?*", (route) => route.fulfill({ status: 503, json: { error: "SYNTHETIC outage" } }), { times: 1 });
  await search.fill(nonce);
  await expect(page.getByRole("alert")).toContainText("SYNTHETIC outage");
  await page.getByRole("button", { name: "Retry" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await row.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("Publication date unavailable");
  await expect(drawer.locator(".msg")).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "Assign service" })).toBeDisabled();
  await drawer.getByRole("combobox", { name: /before assigning a service/ }).selectOption("professional");
  await drawer.getByRole("button", { name: "Assign service" }).click();
  await expect(drawer.getByRole("combobox", { name: /before assigning a service/ })).toHaveCount(0);
  await drawer.getByRole("button", { name: "Flag as false positive" }).click();
  await drawer.getByRole("button", { name: "Reject lead" }).click();
  await expect(drawer).toHaveCount(0);
  await expect(row).toHaveCount(0);
});

test("SYNTHETIC author profile needs explicit permission before drafting", async ({ page }) => {
  const nonce = randomUUID().slice(0, 8);
  const authorUrl = "https://instagram.com/fixture_" + nonce;
  const headers = { "X-ETC": "1" };
  const seed = await page.request.post("/api/action", {
    headers,
    data: {
      action: "import", source: "manual",
      item: {
        text: "SYNTHETIC " + nonce + ". I need English coaching for my job interview next week.",
        synthetic: true, authorUrl,
      },
    },
  });
  expect(seed.ok()).toBe(true);
  const { id } = await seed.json();
  const contacts = await (await page.request.get("/api/list?tab=leads&q=" + nonce)).json();
  const channel = contacts.find((r: any) => r.id === id).channels[0];
  expect(channel).toMatchObject({ allowed: false, needsPermission: true, draft: null, link: null });
  await page.goto("/#leads");
  const row = page.locator(".row", { hasText: nonce });
  await row.click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("fixture_" + nonce);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(drawer.getByRole("button", { name: "Approve draft" })).toHaveCount(0);
  const evidence = drawer.getByRole("textbox", { name: /Permission evidence/ });
  const grant = drawer.getByRole("button", { name: "Record permission" });
  await expect(evidence).toHaveValue("");
  await expect(grant).toBeDisabled();
  await evidence.fill("   abc   ");
  await expect(grant).toBeDisabled();
  await evidence.fill("SYNTHETIC fixture agreed to a single Instagram reply during test review.");
  await grant.click();
  await expect(evidence).toHaveCount(0);
  await expect(drawer.getByRole("textbox", { name: /Review draft/ })).toHaveValue(/.{20}/);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  const revoke = await page.request.post("/api/action", { headers, data: { action: "revoke", id: channel.id } });
  expect(revoke.ok()).toBe(true);
  await page.reload();
  await row.click();
  await expect(drawer.getByRole("textbox")).toHaveCount(0);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(grant).toHaveCount(0);
});

test("SYNTHETIC manual reply and new email draft stay in review on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const nonce = randomUUID().slice(0,8);
  const seed = await page.request.post("/api/action", {headers: {"X-ETC":"1"}, data: {
    action: "import", source: "manual", item: {synthetic:true, url:"https://board.fixture.invalid/thread/"+nonce,
      text:"SYNTHETIC " + nonce + ". I need help practising English for my job interview next week."}
  }});
  expect(seed.ok()).toBe(true);
  await page.goto("/#leads");
  await page.locator(".row",{hasText:nonce}).click();
  const drawer=page.getByRole("dialog");
  const select=drawer.getByLabel("Add a verified contact or reply");
  await select.selectOption("Platform reply");
  const submit=drawer.getByRole("button",{name:"Save and prepare draft"});
  await expect(submit).toBeDisabled();
  await drawer.getByLabel("How did the learner invite this reply?").fill("SYNTHETIC replies invited on the original thread");
  await expect(submit).toBeEnabled();
  await page.screenshot({path:".work/reply-phone.png"});
  await submit.click();
  await expect(drawer.getByLabel("Review draft")).toHaveValue(/.{20}/);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(select.locator("option[value='Platform reply']")).toHaveCount(0);
  await select.selectOption("Email");
  await drawer.getByLabel("Learner’s email").fill("first@fixture.invalid");
  await drawer.getByLabel("How did the learner invite this contact?").fill("SYNTHETIC previous address");
  await drawer.getByLabel("Learner’s email").fill(nonce+"@fixture.invalid");
  await expect(drawer.getByLabel("How did the learner invite this contact?")).toHaveValue("");
  await expect(submit).toBeDisabled();
  await drawer.getByLabel("How did the learner invite this contact?").fill("SYNTHETIC requested email during review");
  await submit.click();
  await expect(drawer.locator(".reach.Email textarea")).toHaveValue(/.{20}/);
  await expect(drawer.getByRole("link")).toHaveCount(0);
  await expect(drawer.getByRole("button",{name:"Approve draft"})).toHaveCount(2);
  await drawer.getByRole("button",{name:"Close"}).click();
  await page.goto("/#dm");
  await expect(page.locator(".row",{hasText:nonce})).toContainText("Reply on original post");
  await expect(page.locator(".row",{hasText:nonce}).getByRole("link")).toHaveCount(0);
});
