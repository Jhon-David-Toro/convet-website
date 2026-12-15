import { randomUUID } from "node:crypto";

import { HttpError, notFound } from "../http.mjs";
import { db } from "../store.mjs";
import { pricesOf, serviceOf, serviceView, staffUser } from "../views.mjs";
import { created, ok } from "./result.mjs";

/**
 * Loads the only branch of the mock, or 404.
 *
 * @param ctx Request context.
 * @returns The branch row.
 */
function branch({ params }) {
  if (params.id !== db().branch.idBranch) throw notFound("Branch");
  return db().branch;
}

function listBranches({ me }) {
  return ok(me.role === "ADMIN" ? [db().branch] : [db().branch].filter((b) => b.isActive));
}

function setStatus(ctx) {
  const target = branch(ctx);
  target.isActive = Boolean(ctx.body.isActive);
  return ok(target);
}

function branchStaff(ctx) {
  const target = branch(ctx);
  const rows = db().staffBranches.filter((sb) => sb.branchId === target.idBranch && sb.isActive);
  const staff = (sb) => db().staff.find((s) => s.idStaff === sb.staffId);
  if (ctx.me.role === "CUSTOMER") {
    return ok(rows.map((sb) => ({ idStaff: staff(sb).idStaff, firstName: staffUser(staff(sb)).firstName, lastName: staffUser(staff(sb)).lastName, specialty: staff(sb).specialty })));
  }
  return ok(rows.map((sb) => {
    const { idUser, firstName, lastName, email, mobileNumber, role } = staffUser(staff(sb));
    return { ...sb, staff: { ...staff(sb), user: { idUser, firstName, lastName, email, mobileNumber, role } } };
  }));
}

function branchServices(ctx) {
  branch(ctx);
  const visible = db().branchServices.filter((bs) => ctx.me.role === "ADMIN" || bs.isActive);
  return ok(visible.map((bs) => ({ ...bs, service: serviceOf(bs), prices: pricesOf(bs) })));
}

function assignService(ctx) {
  const target = branch(ctx);
  const row = { idBranchService: randomUUID(), branchId: target.idBranch, serviceId: ctx.body.serviceId, isActive: true };
  db().branchServices.push(row);
  return created(row);
}

function branchServiceOf({ params }) {
  const row = db().branchServices.find((bs) => bs.idBranchService === params.bs);
  if (!row) throw notFound("Branch service");
  return row;
}

function setServiceStatus(ctx) {
  const row = branchServiceOf(ctx);
  row.isActive = Boolean(ctx.body.isActive);
  return ok(row);
}

function setPrice(ctx) {
  const row = branchServiceOf(ctx);
  const now = new Date().toISOString();
  pricesOf(row).filter((p) => !p.validUntil).forEach((p) => (p.validUntil = now));
  const price = { idBranchServicePrice: randomUUID(), branchServiceId: row.idBranchService, amount: Number(ctx.body.amount).toFixed(2), validFrom: now, validUntil: null };
  db().prices.push(price);
  return ok(price);
}

function listServices({ hasAuthHeader }) {
  const visible = db().services.filter((s) => hasAuthHeader || (s.isPublished && s.isActive));
  return ok(visible.map(serviceView));
}

function createService({ body }) {
  if (db().services.some((s) => s.slug === body.slug)) throw new HttpError(409, "A service with this slug already exists");
  const service = { idService: randomUUID(), name: body.name, slug: body.slug, description: body.description ?? null, shortDescription: body.shortDescription ?? null, isPublished: true, isActive: true, categoryId: body.categoryId };
  db().services.push(service);
  db().branchServices.push({ idBranchService: randomUUID(), branchId: db().branch.idBranch, serviceId: service.idService, isActive: false });
  return created(service);
}

function listCategories({ hasAuthHeader }) {
  return ok(db().categories.filter((c) => hasAuthHeader || c.isActive));
}

function serviceBranches({ params }) {
  return ok(db().branchServices.filter((bs) => bs.serviceId === params.id).map((bs) => ({ ...bs, branch: db().branch, prices: pricesOf(bs) })));
}

export const catalogRoutes = [
  { method: "GET", path: "/branches", access: "user", handler: listBranches },
  { method: "GET", path: "/branches/:id", access: "user", handler: (ctx) => ok(branch(ctx)) },
  { method: "PATCH", path: "/branches/:id", access: "admin", handler: (ctx) => ok(Object.assign(branch(ctx), ctx.body)) },
  { method: "PATCH", path: "/branches/:id/status", access: "admin", handler: setStatus },
  { method: "GET", path: "/branches/:id/staff", access: "user", handler: branchStaff },
  { method: "GET", path: "/branches/:id/services", access: "user", handler: branchServices },
  { method: "POST", path: "/branches/:id/services", access: "admin", handler: assignService },
  { method: "PATCH", path: "/branches/:id/services/:bs/status", access: "admin", handler: setServiceStatus },
  { method: "PATCH", path: "/branches/:id/services/:bs/price", access: "admin", handler: setPrice },
  { method: "GET", path: "/branches/:id/services/:bs/prices", access: "user", handler: (ctx) => ok(pricesOf(branchServiceOf(ctx))) },
  { method: "GET", path: "/services", access: "optional", handler: listServices },
  { method: "POST", path: "/services", access: "admin", handler: createService },
  { method: "GET", path: "/services/:id/branches", access: "user", handler: serviceBranches },
  { method: "GET", path: "/service-categories", access: "optional", handler: listCategories },
];
