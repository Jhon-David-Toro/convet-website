/**
 * Shared steps (navigation, session, generic assertions and interactions) and the hooks of the suite: skip tags and
 * a screenshot after every step as visual evidence.
 */
import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import { CREDENTIALS, HOME_BY_ROLE, LIVE } from "../support/env.constants";
import type { Role } from "../support/env.types";
import { test } from "../support/fixtures";

export const { Given, When, Then, Before, AfterStep } = createBdd(test);

// ---- hooks ---------------------------------------------------------------------------------------------------------

// Scenarios that depend on the seeded data of the mock backend are skipped against a deployed site.
Before({ tags: "@mock-only" }, async ({ $test }) => {
  $test.skip(LIVE, "needs the seeded data of the mock backend");
});

// Visual evidence: a screenshot after every step, attached to the Playwright and Cucumber reports.
AfterStep(async ({ page, $testInfo, $step }) => {
  if (page.isClosed()) return;
  const body = await page.screenshot({ type: "jpeg", quality: 60 }).catch(() => undefined);
  if (body) await $testInfo.attach(`step · ${$step.title}`, { body, contentType: "image/jpeg" });
});

// ---- navigation / session --------------------------------------------------------------------------------------------

Given("I open {string}", async ({ page }, path: string) => {
  await page.goto(path);
});

When("I go to {string}", async ({ page }, path: string) => {
  await page.goto(path);
});

Given("I am signed in as the {word}", async ({ page }, role: string) => {
  const { email, password } = CREDENTIALS[role as Role];
  const response = await page.request.post("/api/auth/login", { data: { email, password } });
  expect(response.status(), `login of the ${role}`).toBe(200);
  await page.goto(HOME_BY_ROLE[role as Role]);
});

When("I reload the page", async ({ page }) => {
  await page.reload();
});

// ---- assertions --------------------------------------------------------------------------------------------------------

Then("I should be on {string}", async ({ page }, path: string) => {
  await expect(page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\?.*)?$`));
});

Then("I should end up on {string}", async ({ page }, path: string) => {
  await page.waitForURL((url) => url.pathname === path || url.pathname.startsWith(`${path}/`), { timeout: 20_000 });
});

Then("the page title should contain {string}", async ({ page }, title: string) => {
  await expect(page).toHaveTitle(new RegExp(title, "i"));
});

Then("I should see the heading {string}", async ({ page }, heading: string) => {
  await expect(page.getByRole("heading", { name: heading }).first()).toBeVisible();
});

Then("I should see the text {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text).first()).toBeVisible();
});

Then("I should not see the text {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text)).toHaveCount(0);
});

Then("I should see an alert containing {string}", async ({ page }, text: string) => {
  await expect(page.getByRole("alert").filter({ hasText: text }).first()).toBeVisible();
});

Then("the page should not show a crash screen", async ({ page }) => {
  await expect(page.getByText(/this page couldn.t load/i)).toHaveCount(0);
  await expect(page.getByText(/application error/i)).toHaveCount(0);
});

// ---- generic interactions ------------------------------------------------------------------------------------------------

When("I click the button {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).first().click();
});

When("I click the link {string}", async ({ page }, name: string) => {
  await page.getByRole("link", { name }).first().click();
});

When("I fill {string} with {string}", async ({ page }, label: string, value: string) => {
  await page.getByLabel(label, { exact: true }).first().fill(value);
});

When("I tick {string}", async ({ page }, label: string) => {
  await page.locator("label", { hasText: label }).first().click({ position: { x: 8, y: 8 } });
});

// Scenarios that hit a defect of the application are expected to fail (documented, not hidden): when the defect is
// fixed the scenario "unexpectedly passes" and fails the run, which is the signal to remove the tag.
Before({ tags: "@known-bug" }, async ({ $test }) => {
  $test.fail(true, "known application defect, see the scenario comment");
});

// Against a deployed site the credentials must be provided (E2E_CUSTOMER_EMAIL, ...); without them these scenarios are skipped.
Before({ tags: "@needs-login" }, async ({ $test }) => {
  $test.skip(LIVE && !process.env.E2E_CUSTOMER_EMAIL, "set E2E_CUSTOMER_EMAIL / E2E_CUSTOMER_PASSWORD (and STAFF / ADMIN) to run login scenarios against a deployed site");
});
