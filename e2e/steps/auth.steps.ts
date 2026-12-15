/** Steps of the sign-in form. */
import { CREDENTIALS } from "../support/env.constants";
import type { Role } from "../support/env.types";
import { When } from "./common.steps";

When("I sign in with the credentials of the {word}", async ({ page }, role: string) => {
  const { email, password } = CREDENTIALS[role as Role];
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
});

When("I sign in with email {string} and password {string}", async ({ page }, email: string, password: string) => {
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
});
