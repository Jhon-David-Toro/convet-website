import { randomUUID } from "node:crypto";

import { badRequest, HttpError, notFound, paginate } from "../http.mjs";
import { db } from "../store.mjs";
import { appointmentById, reviewView } from "../views.mjs";
import { created, ok } from "./result.mjs";

const page = (reviews, query, mode) => ok(paginate(reviews.map((r) => reviewView(r, mode)), query));

function mineList({ me, query }) {
  const ids = db().appointments.filter((a) => a.customerId === me.idUser).map((a) => a.idAppointment);
  return page(db().reviews.filter((r) => ids.includes(r.appointmentId)), query, "mine");
}

function adminList({ query }) {
  const status = query.get("status");
  return page(db().reviews.filter((r) => !status || r.status === status), query, "admin");
}

function create({ me, body }) {
  const appointment = appointmentById(body.appointmentId);
  if (!appointment || appointment.customerId !== me.idUser || appointment.status !== "COMPLETED") throw badRequest("Only completed appointments can be reviewed");
  if (db().reviews.some((r) => r.appointmentId === appointment.idAppointment)) throw new HttpError(409, "This appointment already has a review");
  const review = { idReview: randomUUID(), appointmentId: appointment.idAppointment, rating: body.rating, comment: body.comment ?? null, status: "PENDING", createdAt: new Date().toISOString() };
  db().reviews.push(review);
  return created(review);
}

function reviewOf({ params }) {
  const review = db().reviews.find((r) => r.idReview === params.id);
  if (!review) throw notFound("Review");
  return review;
}

export const reviewRoutes = [
  { method: "GET", path: "/reviews/public", access: "public", handler: ({ query }) => page(db().reviews.filter((r) => r.status === "APPROVED"), query, "public") },
  { method: "GET", path: "/reviews/mine", access: "user", handler: mineList },
  { method: "GET", path: "/reviews", access: "admin", handler: adminList },
  { method: "POST", path: "/reviews", access: "user", handler: create },
  { method: "GET", path: "/reviews/:id", access: "user", handler: (ctx) => ok(reviewView(reviewOf(ctx), "mine")) },
  { method: "PATCH", path: "/reviews/:id", access: "user", handler: (ctx) => ok(Object.assign(reviewOf(ctx), ctx.body)) },
  { method: "PATCH", path: "/reviews/:id/moderation", access: "admin", handler: (ctx) => ok(Object.assign(reviewOf(ctx), { status: ctx.body.status })) },
];
