import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

// The first time on a computer: npx playwright install chromium
const PORT = 3100;
/** Cloud machines have a browser of their own here. */
const cloudBrowser = "/opt/pw-browsers/chromium";
const launchOptions = existsSync(cloudBrowser) ? { executablePath: cloudBrowser } : {};

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: "en-GB",
    timezoneId: "Europe/Madrid",
    contextOptions: { reducedMotion: "reduce" },
    launchOptions,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npm run build && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    reuseExistingServer: true,
  },
});
