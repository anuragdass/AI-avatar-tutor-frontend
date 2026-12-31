import { defineConfig, devices } from "@playwright/test"

/** Uses the real backend, so it must be running. With local models this costs nothing. */
export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  expect: { timeout: 45_000 }, // a local model may have to load first
  workers: 1, // local models answer one request at a time
  reporter: "list",
  use: {
    actionTimeout: 10_000,
    ...devices["Desktop Chrome"],
    channel: "chrome",
    baseURL: "http://localhost:5173",
    trace: "retain-on-failure",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
})
