/** Steps of the customer app: pets, booking, appointments, reviews and account settings. */
import { expect, type Page } from "@playwright/test";

import { When, Then } from "./common.steps";

/**
 * The open modal dialog of the page.
 *
 * @param page Playwright page.
 * @returns Locator of the dialog.
 */
const dialog = (page: Page) => page.getByRole("dialog");

When("I open the add pet form", async ({ page }) => {
  await page.getByRole("button", { name: "Add a pet" }).first().click();
  await expect(dialog(page)).toBeVisible();
});

When("I register a pet named {string} of species {string}", async ({ page }, name: string, species: string) => {
  await page.getByRole("button", { name: "Add a pet" }).first().click();
  const form = dialog(page);
  await form.getByLabel("Name", { exact: true }).fill(name);
  await form.getByRole("combobox", { name: "Species" }).click();
  await page.getByRole("option", { name: species }).click();
  await form.getByRole("button", { name: "Save pet" }).click();
  await expect(form).toBeHidden();
});

When("I confirm archiving the pet", async ({ page }) => {
  await dialog(page).getByRole("button", { name: "Archive pet" }).click();
});

When("I open the cancel dialog of the first appointment", async ({ page }) => {
  await page.getByRole("link", { name: "Cancel" }).first().click();
  await expect(page.getByLabel("Reason for cancellation")).toBeVisible();
});

When("I cancel the first appointment with the reason {string}", async ({ page }, reason: string) => {
  await page.getByRole("link", { name: "Cancel" }).first().click();
  await page.getByLabel("Reason for cancellation").fill(reason);
  await page.getByRole("button", { name: "Cancel appointment" }).click();
  await expect(page.getByLabel("Reason for cancellation")).toBeHidden();
});

Then("the unread notifications counter should be 0", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Unread\s*0/ })).toBeVisible();
});

When("I leave a review of {int} stars saying {string}", async ({ page }, stars: number, comment: string) => {
  await page.getByRole("button", { name: /review for/i }).first().click();
  const form = dialog(page);
  await form.getByRole("radio", { name: `${stars} of 5 stars` }).click({ force: true });
  await form.getByLabel("Comment").fill(comment);
  await form.getByRole("button", { name: "Send review" }).click();
  await expect(form).toBeHidden();
});

Then("the field {string} should have the value {string}", async ({ page }, label: string, value: string) => {
  await expect(page.getByLabel(label, { exact: true }).first()).toHaveValue(value);
});

When("I change the password from {string} to {string}", async ({ page }, current: string, next: string) => {
  await page.getByRole("button", { name: "Change password" }).click();
  const form = dialog(page);
  await form.getByLabel("Current password").fill(current);
  await form.getByLabel("New password", { exact: true }).fill(next);
  await form.getByLabel("Repeat new password").fill(next);
  await form.getByRole("button", { name: "Update password" }).click();
});

When("I book {string} for {string} with {string} on {string} at {string}", async ({ page }, service: string, pet: string, vet: string, day: string, time: string) => {
  const next = () => page.getByRole("button", { name: "Continue" }).click();
  await page.getByText(pet).first().click();
  await next();
  await page.getByText(service).first().click();
  await next();
  await page.getByText(vet).first().click();
  await next();
  await page.getByRole("button", { name: new RegExp(day) }).click();
  await page.getByRole("button", { name: new RegExp(time) }).first().click();
  await next();
  await page.getByRole("button", { name: "Confirm appointment" }).click();
});

When("I open the tab {string}", async ({ page }, name: string) => {
  const tab = page
    .getByRole("tab", { name })
    .or(page.getByRole("link", { name }))
    .or(page.getByRole("button", { name }))
    .or(page.getByRole("radio", { name }));
  await tab.first().click();
});

Then("the dialog should close", async ({ page }) => {
  await expect(dialog(page)).toBeHidden();
});

Then("I should see a link named {string}", async ({ page }, name: string) => {
  await expect(page.getByRole("link", { name }).first()).toBeVisible();
});
