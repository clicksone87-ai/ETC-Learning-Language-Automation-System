import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 120000,
  expect: {
    timeout: 15000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.008, animations: "disabled" },
  },
  use: { baseURL: "http://127.0.0.1:4421", locale: "en-US", timezoneId: "UTC" },
  webServer: {
    command: "node tests/fixture.ts",
    url: "http://127.0.0.1:4421/health",
    reuseExistingServer: false,
    timeout: 60000,
  },
});
