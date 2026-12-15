import { randomUUID } from "node:crypto";

import { ARUBA_OFFSET_HOURS, FIRST_SLOT_UTC_HOUR, SLOT_COUNT, SLOT_MINUTES } from "../seed.constants.mjs";
import { badRequest, forbidden, notFound } from "../http.mjs";
import { db } from "../store.mjs";
import { appointmentById, pricesOf } from "../views.mjs";
import { created, ok } from "./result.mjs";

const ACTIVE = ["PENDING", "CONFIRMED", "IN_PROGRESS"];
const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;

/**
 * Stores a notification for a user.
 *
 * @param userId Recipient.
 * @param type Notification type.
 * @param title Title.
 * @param message Text.
 */
function notify(userId, type, title, message) {
  db().notifications.unshift({ idNotification: randomUUID(), userId, type, title, message, isRead: false, createdAt: new Date().toISOString() });
}

const isTaken = (vetId, start) => db().appointments.some((a) => a.veterinarianId === vetId && ACTIVE.includes(a.status) && new Date(a.startsAt).getTime() === start.getTime());

function localTime(slot) {
  const local = new Date(slot.getTime() - ARUBA_OFFSET_HOURS * HOUR_MS);
  return `${String(local.getUTCHours()).padStart(2, "0")}:${String(local.getUTCMinutes()).padStart(2, "0")}`;
}

/**
 * Free 20-minute slots between 09:00 and 12:00 Aruba time.
 *
 * @param date `YYYY-MM-DD`.
 * @param vetId Veterinarian id.
 * @returns The free slots.
 */
function slotsFor(date, vetId) {
  const first = new Date(`${date}T${FIRST_SLOT_UTC_HOUR}:00:00.000Z`);
  return Array.from({ length: SLOT_COUNT }, (_, i) => new Date(first.getTime() + i * SLOT_MINUTES * MINUTE_MS))
    .filter((slot) => slot.getTime() > Date.now() && !isTaken(vetId, slot))
    .map((slot) => ({ startsAt: slot.toISOString(), localTime: localTime(slot) }));
}

function availability({ query }) {
  const date = query.get("date");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) throw badRequest("date must be a valid ISO date");
  return ok({ branchId: query.get("branchId"), veterinarianId: query.get("veterinarianId"), date, timeZone: "America/Aruba", availableSlots: slotsFor(date, query.get("veterinarianId")) });
}

/**
 * Validates the body of `POST /appointments` and returns its pet, service and start.
 *
 * @param me Customer.
 * @param body Request body.
 * @returns The resolved pet, branch service and start date.
 */
function resolveBooking(me, body) {
  if (me.role !== "CUSTOMER") throw forbidden("Only customers can create appointments through this endpoint");
  const pet = db().pets.find((p) => p.idPet === body.petId && p.ownerId === me.idUser && p.isActive);
  if (!pet) throw notFound("Active pet for this customer");
  const service = db().branchServices.find((bs) => bs.idBranchService === body.branchServiceId && bs.isActive);
  if (!service) throw notFound("Active service in this branch");
  // The UI calendar is pinned to a fixed demo date, so past dates are accepted here.
  const start = new Date(body.startsAt);
  if (Number.isNaN(start.getTime())) throw badRequest("Invalid appointment start date");
  if (isTaken(body.veterinarianId, start)) throw badRequest("Veterinarian already has an appointment at this time");
  return { pet, service, start };
}

function book({ me, body }) {
  const { pet, service, start } = resolveBooking(me, body);
  const appointment = {
    idAppointment: randomUUID(), customerId: me.idUser, petId: pet.idPet, branchId: body.branchId, branchServiceId: service.idBranchService, veterinarianId: body.veterinarianId,
    startsAt: start.toISOString(), endsAt: new Date(start.getTime() + SLOT_MINUTES * MINUTE_MS).toISOString(), status: "PENDING",
    priceAtBooking: pricesOf(service)[0]?.amount ?? "0.00", confirmationExpiresAt: new Date(Date.now() + 15 * MINUTE_MS).toISOString(), notes: body.notes ?? null,
  };
  db().appointments.push(appointment);
  notify(me.idUser, "APPOINTMENT_CREATED", "Appointment requested", `Your request for ${pet.name} is waiting for confirmation.`);
  return created(appointment);
}

/**
 * Loads `/appointments/:id` and checks the caller may see it.
 *
 * @param ctx Request context.
 * @returns The appointment row.
 */
function appointmentOf({ me, params }) {
  const appointment = appointmentById(params.id);
  if (!appointment) throw notFound("Appointment");
  if (appointment.customerId !== me.idUser && me.role === "CUSTOMER") throw forbidden("You do not have access to this appointment");
  return appointment;
}

/**
 * Builds a PATCH transition: it runs only from the allowed statuses and may be restricted to staff.
 *
 * @param from Statuses the appointment may be in.
 * @param apply Mutates the appointment.
 * @param staffOnly Customers cannot do it.
 * @returns A route handler.
 */
function transition(from, apply, staffOnly = false) {
  return (ctx) => {
    if (staffOnly && ctx.me.role === "CUSTOMER") throw forbidden();
    const appointment = appointmentOf(ctx);
    if (!from.includes(appointment.status)) throw badRequest(`Appointment cannot move from ${appointment.status}`);
    apply(appointment, ctx.body);
    return ok(appointment);
  };
}

const cancel = transition(["PENDING", "CONFIRMED"], (a) => {
  a.status = "CANCELLED";
  notify(a.customerId, "APPOINTMENT_CANCELLED", "Appointment cancelled", "Your appointment was cancelled.");
});

const reschedule = transition(["PENDING", "CONFIRMED"], (a, body) => {
  const start = new Date(body.startsAt);
  Object.assign(a, { startsAt: start.toISOString(), endsAt: new Date(start.getTime() + SLOT_MINUTES * MINUTE_MS).toISOString(), veterinarianId: body.veterinarianId ?? a.veterinarianId });
  notify(a.customerId, "APPOINTMENT_RESCHEDULED", "Appointment rescheduled", "Your appointment has a new time.");
});

const confirm = transition(["PENDING"], (a, body) => {
  a.status = "CONFIRMED";
  if (body.endsAt) a.endsAt = body.endsAt;
  notify(a.customerId, "APPOINTMENT_CONFIRMED", "Appointment confirmed", "Your appointment is confirmed.");
}, true);

const reject = transition(["PENDING"], (a, body) => {
  a.status = "REJECTED";
  notify(a.customerId, "APPOINTMENT_REJECTED", "Appointment rejected", body.reason ?? "");
}, true);

const start = transition(["CONFIRMED"], (a) => (a.status = "IN_PROGRESS"), true);

const changeVet = transition(["PENDING", "CONFIRMED"], (a, body) => (a.veterinarianId = body.veterinarianId), true);

const complete = transition(["IN_PROGRESS"], (a, body) => {
  a.status = "COMPLETED";
  a.completedAt = new Date().toISOString();
  const text = (key) => body[key] ?? null;
  db().records.push({
    idMedicalRecord: randomUUID(), appointmentId: a.idAppointment, petId: a.petId, veterinarianId: a.veterinarianId,
    observations: text("observations"), diagnosis: text("diagnosis"), treatment: text("treatment"), recommendations: text("recommendations"), createdAt: new Date().toISOString(),
  });
}, true);

function ofBranch({ params, query }) {
  const byStatus = (a) => !query.get("status") || a.status === query.get("status");
  const byDate = (a) => !query.get("date") || a.startsAt.startsWith(query.get("date"));
  return ok(db().appointments.filter((a) => a.branchId === params.id && byStatus(a) && byDate(a)));
}

export const appointmentRoutes = [
  { method: "GET", path: "/appointments/availability", access: "user", handler: availability },
  { method: "POST", path: "/appointments", access: "user", handler: book },
  { method: "GET", path: "/appointments/mine", access: "user", handler: ({ me }) => ok(db().appointments.filter((a) => a.customerId === me.idUser)) },
  { method: "GET", path: "/appointments/branch/:id", access: "staff", handler: ofBranch },
  { method: "GET", path: "/appointments/customer/:id", access: "staff", handler: ({ params }) => ok(db().appointments.filter((a) => a.customerId === params.id)) },
  { method: "GET", path: "/appointments/:id", access: "user", handler: (ctx) => ok(appointmentOf(ctx)) },
  { method: "GET", path: "/appointments/:id/history", access: "user", handler: () => ok([]) },
  { method: "PATCH", path: "/appointments/:id/cancel", access: "user", handler: cancel },
  { method: "PATCH", path: "/appointments/:id/reschedule", access: "user", handler: reschedule },
  { method: "PATCH", path: "/appointments/:id/confirm", access: "user", handler: confirm },
  { method: "PATCH", path: "/appointments/:id/reject", access: "user", handler: reject },
  { method: "PATCH", path: "/appointments/:id/start", access: "user", handler: start },
  { method: "PATCH", path: "/appointments/:id/complete", access: "user", handler: complete },
  { method: "PATCH", path: "/appointments/:id/veterinarian", access: "user", handler: changeVet },
];
