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
      mask: [page.locator(".status"), page.locator(".col small")],
    });
    expect(await page.evaluate(() => document.body.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 1440, height: 960 });
  await axe(page);
  const nonce = randomUUID().slice(0, 8);
  const seed = await page.request.post("/api/action", {
    headers: { "X-ETC": "1" },
    data: {
      action: "import",
      source: "manual",
      item: {
        text: `SYNTHETIC ${nonce}: I need an English teacher to prepare for job interviews. WhatsApp +52 55 1234 5678, email ana.${nonce}@mail.mx, Instagram https://instagram.com/ana_${nonce}`,
        synthetic: true,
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
  await expect(drawer.getByRole("link", { name: "Send on WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/525512345678\?text=.+/);
  await expect(drawer.getByRole("link", { name: "Open Instagram" })).toHaveAttribute("href", "https://ig.me/m/ana_" + nonce);
  await expect(drawer.getByRole("button", { name: "Not contacted" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(600);
  await page.screenshot({ path: ".work/drawer.png" });
  await axe(page);
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await page.goto("/#email");
  await expect(page.locator(".note")).toContainText("confident@evolvingtheconversation.com");
  await expect(page.locator(".row", { hasText: nonce })).toBeVisible();
  await page.screenshot({ path: ".work/email-tab.png", fullPage: true });
  await page.locator(".row", { hasText: nonce }).click();
  await page.getByRole("button", { name: "Contacted", exact: true }).click();
  await expect(page.locator(".row", { hasText: nonce })).toHaveCount(0);
  await page.locator('.tabs a[href="#contacted"]').click();
  await page.locator(".row", { hasText: nonce }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.locator(".row", { hasText: nonce }).getByText("Removed")).toBeVisible();
  await page.screenshot({ path: ".work/contacted-tab.png", fullPage: true });
  await page.locator('.tabs a[href="#whatsapp"]').click();
  await expect(page.locator(".row", { hasText: nonce })).toHaveCount(0);
  expect(errors).toEqual([]);
});
