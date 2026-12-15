import { notFound } from "../http.mjs";
import { db } from "../store.mjs";
import { staffUser } from "../views.mjs";
import { ok } from "./result.mjs";

const SAFE_USER_FIELDS = ["firstName", "lastName", "email", "mobileNumber", "role"];

function staffOf({ params }) {
  const staff = db().staff.find((s) => s.idStaff === params.id);
  if (!staff) throw notFound("Staff");
  return staff;
}

function listStaff() {
  return ok(db().staff.map((s) => ({ ...s, user: Object.fromEntries(SAFE_USER_FIELDS.map((key) => [key, staffUser(s)[key]])) })));
}

function myBranches({ me }) {
  const isStaff = db().staff.some((s) => s.userId === me.idUser);
  const branch = db().branch;
  return ok(isStaff ? [{ branchId: branch.idBranch, name: branch.name, timeZone: branch.timeZone, isActive: true }] : []);
}

function setStatus(ctx) {
  const staff = staffOf(ctx);
  staff.isActive = Boolean(ctx.body.isActive);
  return ok(staff);
}

export const staffRoutes = [
  { method: "GET", path: "/staff/me/branches", access: "user", handler: myBranches },
  { method: "GET", path: "/staff", access: "admin", handler: listStaff },
  { method: "GET", path: "/staff/:id", access: "user", handler: (ctx) => ok({ ...staffOf(ctx), user: staffUser(staffOf(ctx)) }) },
  { method: "PATCH", path: "/staff/:id/status", access: "admin", handler: setStatus },
  { method: "GET", path: "/staff/:id/branches", access: "user", handler: (ctx) => ok(db().staffBranches.filter((sb) => sb.staffId === staffOf(ctx).idStaff).map((sb) => ({ ...sb, branch: db().branch }))) },
];
