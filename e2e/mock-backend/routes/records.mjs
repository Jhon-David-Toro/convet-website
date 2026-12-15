import { forbidden, notFound, omit, paginate } from "../http.mjs";
import { db } from "../store.mjs";
import { petById, recordView } from "../views.mjs";
import { ok } from "./result.mjs";

const EDITABLE = ["observations", "diagnosis", "treatment", "recommendations"];

function recordOf({ me, params }) {
  const record = db().records.find((r) => r.idMedicalRecord === params.id);
  if (!record) throw notFound("Medical record");
  if (petById(record.petId).ownerId !== me.idUser && me.role === "CUSTOMER") throw forbidden("You are not authorized to access this medical record");
  return record;
}

function ofPet({ me, params, query }) {
  const pet = petById(params.id);
  if (!pet) throw notFound("Pet");
  if (pet.ownerId !== me.idUser && me.role === "CUSTOMER") throw forbidden("You are not authorized to access these records");
  const records = db().records.filter((r) => r.petId === pet.idPet).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return ok(paginate(records.map((r) => recordView(r)), query));
}

function update(ctx) {
  if (ctx.me.role === "CUSTOMER") throw forbidden();
  const record = recordOf(ctx);
  Object.assign(record, Object.fromEntries(Object.entries(ctx.body).filter(([key]) => EDITABLE.includes(key))));
  return ok(omit(recordView(record, true), "appointment"));
}

export const recordRoutes = [
  { method: "GET", path: "/medical-records/pet/:id", access: "user", handler: ofPet },
  { method: "GET", path: "/medical-records/:id", access: "user", handler: (ctx) => ok(recordView(recordOf(ctx), true)) },
  { method: "PATCH", path: "/medical-records/:id", access: "user", handler: update },
];
