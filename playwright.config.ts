import { defineConfig, devices } from "@playwright/test";

const channel = process.env.PLAYWRIGHT_CHANNEL;
const baseURL = "http://127.0.0.1:3101";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...(channel ? { channel } : {}),
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(channel ? { channel } : {}),
      },
    },
  ],
  webServer: {
    command:
      "bun run build && DEMOS_ENABLED=true LIVE_NEURALCODE_INVITE_CODE=test-invite LAB_DAILY_UNLOCK_CAP=1000 bun run start -p 3101",
    url: `${baseURL}/lab`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
