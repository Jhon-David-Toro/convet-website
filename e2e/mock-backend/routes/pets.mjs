import { randomUUID } from "node:crypto";

import { badRequest, forbidden, notFound } from "../http.mjs";
import { db } from "../store.mjs";
import { petById } from "../views.mjs";
import { created, ok } from "./result.mjs";

function newPet(ownerId, body) {
  if (!body.name || !body.species) throw badRequest(["name should not be empty"]);
  const pet = { idPet: randomUUID(), ownerId, name: body.name, species: body.species, breed: body.breed ?? null, color: body.color ?? null, sex: body.sex ?? "UNKNOWN", dateOfBirth: body.dateOfBirth ?? null, isActive: true };
  db().pets.push(pet);
  return created(pet);
}

/**
 * Loads `/pets/:id` and checks the caller owns it (or is staff).
 *
 * @param ctx Request context.
 * @returns The pet row.
 */
function ownPet({ me, params }) {
  const pet = petById(params.id);
  if (!pet) throw notFound("Pet");
  if (pet.ownerId !== me.idUser && me.role === "CUSTOMER") throw forbidden("You do not have access to this pet");
  return pet;
}

function deactivate(ctx) {
  const pet = ownPet(ctx);
  pet.isActive = false;
  return ok({ idPet: pet.idPet, name: pet.name, isActive: false });
}

function staffPet({ params }) {
  const pet = petById(params.id);
  if (!pet) throw notFound("Pet");
  return ok(pet);
}

export const petRoutes = [
  { method: "GET", path: "/pets", access: "user", handler: ({ me }) => ok(db().pets.filter((p) => p.ownerId === me.idUser && p.isActive)) },
  { method: "POST", path: "/pets", access: "user", handler: ({ me, body }) => newPet(me.idUser, body) },
  { method: "GET", path: "/pets/owner/:ownerId", access: "staff", handler: ({ params }) => ok(db().pets.filter((p) => p.ownerId === params.ownerId && p.isActive)) },
  { method: "POST", path: "/pets/owner/:ownerId", access: "staff", handler: ({ params, body }) => newPet(params.ownerId, body) },
  { method: "GET", path: "/pets/staff/:id", access: "staff", handler: staffPet },
  { method: "GET", path: "/pets/:id", access: "user", handler: (ctx) => ok(ownPet(ctx)) },
  { method: "PATCH", path: "/pets/:id", access: "user", handler: (ctx) => ok(Object.assign(ownPet(ctx), ctx.body)) },
  { method: "PATCH", path: "/pets/:id/deactivate", access: "user", handler: deactivate },
];
