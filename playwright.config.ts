import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:15173",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 375, height: 812 },
      },
    },
  ],
  // No API runs: a spec that needs one fakes it at the browser's /api (`tests/api.ts`).
  webServer: [
    {
      command: "node_modules/.bin/vite --port 15173",
      url: "http://127.0.0.1:15173",
      reuseExistingServer: false,
    },
    {
      // the production build, as a host would serve it (`tests/signin.spec.ts`)
      command:
        "node_modules/.bin/vite build && exec node_modules/.bin/vite preview --port 15174",
      url: "http://127.0.0.1:15174",
      reuseExistingServer: false,
    },
  ],
});
