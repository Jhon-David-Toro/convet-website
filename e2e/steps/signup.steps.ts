/** Steps of the registration form. */
import type { Page } from "@playwright/test";

import { CREDENTIALS } from "../support/env.constants";
import { When } from "./common.steps";

/**
 * Fills every field of the sign-up form.
 *
 * @param page Playwright page on /sign-up.
 * @param email Email to register.
 * @param password Password.
 * @param confirm Value of the confirmation field.
 */
async function fillSignUp(page: Page, email: string, password: string, confirm: string) {
  await page.getByLabel("First name").fill("Eva");
  await page.getByLabel("Last name").fill("Explorer");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mobile (WhatsApp)").fill("+297 593 2211");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByLabel("Confirm password").fill(confirm);
}

When("I fill the sign-up form with a new email and password {string} confirmed as {string}", async ({ page, world }, password: string, confirm: string) => {
  world.email = `e2e.${Date.now()}@example.com`;
  world.password = password;
  await fillSignUp(page, world.email, password, confirm);
});

When("I fill the sign-up form with email {string} and password {string}", async ({ page }, email: string, password: string) => {
  await fillSignUp(page, email === "customer@convet.test" ? CREDENTIALS.customer.email : email, password, password);
});

When("I sign in with the new account", async ({ page, world }) => {
  await page.getByLabel("Email").fill(world.email!);
  await page.getByLabel("Password").fill(world.password!);
  await page.getByRole("button", { name: "Sign in" }).click();
});
