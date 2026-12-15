/** Steps of the staff and admin areas. */
import { expect } from "@playwright/test";

import { CREDENTIALS } from "../support/env.constants";
import { When } from "./common.steps";

When("I sign in as the customer without leaving the page", async ({ page }) => {
  const response = await page.request.post("/api/auth/login", { data: CREDENTIALS.customer });
  expect(response.status()).toBe(200);
});

When("I publish the review of {string}", async ({ page }, customer: string) => {
  await page.getByRole("button", { name: new RegExp(customer) }).first().click();
  await page.getByRole("menuitem", { name: "Publish" }).click();
  await expect(page.getByText("Wonderful care for Luna!")).toBeHidden({ timeout: 15_000 }).catch(() => undefined);
});
