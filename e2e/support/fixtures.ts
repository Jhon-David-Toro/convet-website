import { test as base } from "playwright-bdd";

import { LIVE, MOCK_URL } from "./env.constants";
import type { World } from "./fixtures.types";

/**
 * Playwright `test` of the suite. It adds `world` (scratch space shared by the steps of one scenario) and an automatic
 * fixture that restores the seed data of the mock backend before every scenario.
 */
export const test = base.extend<{ world: World; resetBackend: void }>({
  world: async ({}, use) => {
    await use({});
  },
  resetBackend: [
    async ({}, use) => {
      if (!LIVE) await fetch(`${MOCK_URL}/__reset`, { method: "POST" });
      await use();
    },
    { auto: true },
  ],
});
