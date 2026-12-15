import { randomUUID } from "node:crypto";

import { badRequest, HttpError, notFound } from "../http.mjs";
import { db } from "../store.mjs";
import { publicUser, userById } from "../views.mjs";
import { assertOwnerOrStaff, created, ok } from "./result.mjs";

const REQUIRED = ["firstName", "lastName", "email", "mobileNumber", "password"];
const EDITABLE = ["firstName", "lastName", "mobileNumber", "whatsappReminders"];

function createUser({ body }) {
  const missing = REQUIRED.filter((key) => !body[key]).map((key) => `${key} should not be empty`);
  if (body.acceptedTermsAndPrivacyPolicy !== true) missing.push("acceptedTermsAndPrivacyPolicy must be true");
  if (missing.length) throw badRequest(missing);
  if (db().users.some((u) => u.email.toLowerCase() === String(body.email).toLowerCase())) throw new HttpError(409, "A user with this email already exists");
  const user = { idUser: randomUUID(), role: "CUSTOMER", createdAt: new Date().toISOString(), whatsappReminders: Boolean(body.whatsappReminders), ...Object.fromEntries(REQUIRED.map((key) => [key, body[key]])) };
  db().users.push(user);
  return created(publicUser(user));
}

/**
 * Loads the target user of `/users/:id` and checks the caller may touch it.
 *
 * @param ctx Request context.
 * @returns The user row.
 */
function target({ me, params }) {
  const user = userById(params.id);
  if (!user) throw notFound("User");
  assertOwnerOrStaff(me, user.idUser);
  return user;
}

function updateProfile(ctx) {
  const user = target(ctx);
  Object.assign(user, Object.fromEntries(Object.entries(ctx.body).filter(([key]) => EDITABLE.includes(key))));
  return ok(publicUser(user));
}

function changeEmail(ctx) {
  const user = target(ctx);
  if (db().users.some((u) => u.email === ctx.body.email && u !== user)) throw new HttpError(409, "A user with this email already exists");
  user.email = ctx.body.email;
  return ok(publicUser(user));
}

function changePassword(ctx) {
  const user = target(ctx);
  if (user.password !== ctx.body.currentPassword) throw badRequest(["currentPassword is incorrect"]);
  user.password = ctx.body.newPassword;
  return ok({ ok: true });
}

export const userRoutes = [
  { method: "POST", path: "/users", access: "public", handler: createUser },
  { method: "GET", path: "/users/:id", access: "user", handler: (ctx) => ok(publicUser(target(ctx))) },
  { method: "PATCH", path: "/users/:id", access: "user", handler: updateProfile },
  { method: "PATCH", path: "/users/:id/email", access: "user", handler: changeEmail },
  { method: "PATCH", path: "/users/:id/password", access: "user", handler: changePassword },
];
