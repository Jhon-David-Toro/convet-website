/** Steps that call the route handlers of the website (/api/auth/*) and inspect responses. */
import { expect, type APIResponse } from "@playwright/test";

import { CREDENTIALS, SESSION_COOKIE } from "../support/env.constants";
import type { Role } from "../support/env.types";
import { Then, When } from "./common.steps";

/** Last response received in the scenario (steps run sequentially in one worker). */
let last: APIResponse;

When("I call POST {string} as the {word}", async ({ request }, path: string, role: string) => {
  last = await request.post(path, { data: CREDENTIALS[role as Role] });
});

When("I call POST {string} with email {string} and password {string}", async ({ request }, path: string, email: string, password: string) => {
  last = await request.post(path, { data: { email, password } });
});

When("I call POST {string} with an empty body", async ({ request }, path: string) => {
  last = await request.post(path, { data: {} });
});

When("I call POST {string}", async ({ page }, path: string) => {
  last = await page.request.post(path);
});

When("I request {string} without following redirects", async ({ request }, path: string) => {
  last = await request.get(path, { maxRedirects: 0 });
});

Then("the response status should be {int}", async ({}, status: number) => {
  expect(last.status()).toBe(status);
});

Then("the session cookie should be httpOnly", async ({}) => {
  const cookie = last.headersArray().find((h) => h.name.toLowerCase() === "set-cookie" && h.value.startsWith(SESSION_COOKIE));
  expect(cookie, "Set-Cookie header").toBeDefined();
  expect(cookie!.value.toLowerCase()).toContain("httponly");
});

Then("the response body should not contain the access token", async ({}) => {
  const body = await last.text();
  expect(body).not.toMatch(/accessToken|tok\./);
});

Then("the session cookie should be cleared", async ({}) => {
  const cookie = last.headersArray().find((h) => h.name.toLowerCase() === "set-cookie" && h.value.startsWith(SESSION_COOKIE));
  expect(cookie?.value ?? "").toMatch(/max-age=0|expires=/i);
});

Then("the response header {string} should contain {string}", async ({}, name: string, value: string) => {
  expect(last.headers()[name.toLowerCase()] ?? "").toContain(value);
});
