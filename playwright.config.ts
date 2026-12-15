import { defineConfig, devices } from "@playwright/test";
import { cucumberReporter, defineBddConfig } from "playwright-bdd";

/**
 * E2E suite: Gherkin features (e2e/features) run by Playwright through playwright-bdd.
 *
 * Two modes:
 *  - mock (default): Next.js (real app) + a stateful mock of the NestJS backend (e2e/mock-backend).
 *    Deterministic, needs no secrets, and the whole customer / staff / admin flows can be exercised.
 *  - real backend: set E2E_BACKEND_URL (e.g. the Render URL) to run the local app against it instead of the mock.
 *  - live: set E2E_BASE_URL to an already deployed site. No servers are started and the scenarios
 *    tagged @mock-only (they rely on seeded data) are skipped. Credentials come from E2E_* variables.
 */
const REAL_BACKEND = process.env.E2E_BACKEND_URL; // local app + a real deployed backend (no mock)
const REMOTE = Boolean(process.env.E2E_BASE_URL);
const APP_PORT = Number(process.env.E2E_APP_PORT ?? 3100);
const MOCK_PORT = Number(process.env.MOCK_BACKEND_PORT ?? 4010);
const baseURL = process.env.E2E_BASE_URL || `http://localhost:${APP_PORT}`;

const testDir = defineBddConfig({
  features: "e2e/features/**/*.feature",
  steps: ["e2e/steps/**/*.ts", "e2e/support/fixtures.ts"],
  outputDir: ".features-gen",
});

export default defineConfig({
  testDir,
  // The mock backend is shared and stateful, so scenarios run one after another.
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 10_000 },
  outputDir: "test-results",
  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
    cucumberReporter("html", { outputFile: "cucumber-report/index.html" }),
    cucumberReporter("json", { outputFile: "cucumber-report/report.json" }),
    ["junit", { outputFile: "test-results/junit.xml" }],
  ],
  use: {
    baseURL,
    // Visual evidence for every scenario: video, screenshots (also per step, see steps/hooks.ts) and trace.
    video: { mode: "on", size: { width: 1280, height: 720 } },
    screenshot: "on",
    trace: "retain-on-failure",
    viewport: { width: 1280, height: 720 },
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } } },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"] },
      // Responsive smoke only: the public pages must also work on a phone.
      grep: /@mobile/,
    },
  ],
  webServer: REMOTE
    ? undefined
    : [
        ...(REAL_BACKEND
          ? []
          : [
              {
                command: "node e2e/mock-backend/server.mjs",
                url: `http://127.0.0.1:${MOCK_PORT}/__health`,
                reuseExistingServer: true,
                timeout: 30_000,
              },
            ]),
        {
          command: process.env.CI ? `pnpm exec next start -p ${APP_PORT}` : `pnpm exec next dev -p ${APP_PORT}`,
          url: `http://localhost:${APP_PORT}`,
          reuseExistingServer: !process.env.CI,
          timeout: 180_000,
          env: { BACKEND_API_URL: REAL_BACKEND || `http://127.0.0.1:${MOCK_PORT}`, NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || `http://localhost:${APP_PORT}` },
        },
      ],
});
