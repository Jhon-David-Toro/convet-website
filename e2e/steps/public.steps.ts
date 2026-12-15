/** Steps of the public pages: contact form, links and static resources. */
import { expect } from "@playwright/test";

import { When, Then } from "./common.steps";

When("I fill the contact form with topic {string} and message {string}", async ({ page }, topic: string, message: string) => {
  await page.getByLabel("Your name").fill("Maria Tester");
  await page.getByLabel("Phone").fill("+297 593 2211");
  await page.getByLabel("Email", { exact: true }).fill("maria@example.com");
  const topicSelect = page.getByRole("combobox", { name: "Topic" });
  await topicSelect.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 250));
  await topicSelect.click();
  await page.getByRole("option", { name: topic }).click();
  await page.getByRole("textbox", { name: "Message" }).fill(message);
  await page.locator("label", { hasText: "I agree that CONVET stores my message" }).click({ position: { x: 8, y: 8 } });
});

Then("the link {string} should point to {string}", async ({ page }, name: string, href: string) => {
  await expect(page.getByRole("link", { name }).first()).toHaveAttribute("href", new RegExp(href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

Then("the address {string} should answer with status {int}", async ({ request }, path: string, status: number) => {
  expect((await request.get(path)).status()).toBe(status);
});

When("I click the quick access card {string}", async ({ page }, name: string) => {
  await page.locator("main").getByRole("link", { name }).first().click();
});
