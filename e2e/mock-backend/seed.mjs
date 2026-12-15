import { randomUUID } from "node:crypto";

import { DAY_MS, FIRST_SLOT_UTC_HOUR, PASSWORD, SEED_IDS as I, SLOT_MINUTES } from "./seed.constants.mjs";
import { store } from "./store.mjs";

const iso = (value) => new Date(value).toISOString();

/**
 * A date relative to now at a fixed UTC hour (13:00Z by default, 09:00 in Aruba).
 *
 * @param days Offset in days.
 * @param hour UTC hour.
 * @returns The date.
 */
function nowPlus(days, hour = FIRST_SLOT_UTC_HOUR) {
  const date = new Date(Date.now() + days * DAY_MS);
  date.setUTCHours(hour, 0, 0, 0);
  return date;
}

/**
 * Builds an appointment of the demo customer's pet.
 *
 * @param fields Fields that differ from the defaults.
 * @returns The appointment row.
 */
function appointment(fields) {
  const start = new Date(fields.startsAt);
  return {
    customerId: I.customer, petId: I.pet, branchId: I.branch, veterinarianId: I.vet, confirmationExpiresAt: null, notes: null,
    endsAt: iso(start.getTime() + SLOT_MINUTES * 60_000), ...fields, startsAt: iso(start),
  };
}

/**
 * Builds a user row.
 *
 * @param fields idUser, names, email, mobile and role.
 * @returns The user row.
 */
function user(fields) {
  return { password: PASSWORD, whatsappReminders: false, createdAt: iso(Date.now() - 30 * DAY_MS), ...fields };
}

function catalog() {
  const created = iso(Date.now() - 30 * DAY_MS);
  return {
    categories: [
      { idCategory: I.catConsult, name: "Consultations", slug: "consultations", description: "Check-ups and consultations", isActive: true },
      { idCategory: I.catVaccine, name: "Vaccinations", slug: "vaccinations", description: "Vaccines and prevention", isActive: true },
    ],
    services: [
      { idService: I.svcConsult, name: "General consultation", slug: "general-consultation", description: "A complete check-up of your pet by one of our vets.", shortDescription: "Complete check-up", isPublished: true, isActive: true, categoryId: I.catConsult },
      { idService: I.svcVaccine, name: "Vaccination", slug: "vaccination", description: "Core and optional vaccines for dogs and cats.", shortDescription: "Keep your pet protected", isPublished: true, isActive: true, categoryId: I.catVaccine },
    ],
    branchServices: [
      { idBranchService: I.bsConsult, branchId: I.branch, serviceId: I.svcConsult, isActive: true },
      { idBranchService: I.bsVaccine, branchId: I.branch, serviceId: I.svcVaccine, isActive: true },
    ],
    prices: [
      { idBranchServicePrice: randomUUID(), branchServiceId: I.bsConsult, amount: "85.00", validFrom: created, validUntil: null },
      { idBranchServicePrice: randomUUID(), branchServiceId: I.bsVaccine, amount: "45.00", validFrom: created, validUntil: null },
    ],
  };
}

function people() {
  return {
    users: [
      user({ idUser: I.customer, firstName: "Maria", lastName: "Tester", email: "customer@convet.test", mobileNumber: "+297 593 2211", role: "CUSTOMER", whatsappReminders: true }),
      user({ idUser: I.vetUser, firstName: "Ana", lastName: "Vet", email: "vet@convet.test", mobileNumber: "+297 593 0001", role: "STAFF" }),
      user({ idUser: I.adminUser, firstName: "Admin", lastName: "Convet", email: "admin@convet.test", mobileNumber: "+297 593 0002", role: "ADMIN" }),
    ],
    staff: [{ idStaff: I.vet, userId: I.vetUser, staffNumber: "VET-001", position: "VETERINARIAN", specialty: "Small animals", isActive: true }],
    staffBranches: [{ idStaffBranch: randomUUID(), staffId: I.vet, branchId: I.branch, startDate: iso(Date.now() - 30 * DAY_MS), endDate: null, isActive: true }],
    pets: [{ idPet: I.pet, ownerId: I.customer, name: "Luna", species: "DOG", breed: "Labrador", color: "Golden", sex: "FEMALE", dateOfBirth: "2020-05-10", isActive: true }],
  };
}

function visits() {
  const record = (id, appointmentId, days, fields) => ({ idMedicalRecord: id, appointmentId, petId: I.pet, veterinarianId: I.vet, createdAt: iso(nowPlus(days)), ...fields });
  return {
    appointments: [
      appointment({ idAppointment: I.apptDone, branchServiceId: I.bsConsult, startsAt: nowPlus(-10), status: "COMPLETED", priceAtBooking: "85.00", completedAt: iso(nowPlus(-10)) }),
      appointment({ idAppointment: I.apptDone2, branchServiceId: I.bsVaccine, startsAt: nowPlus(-20), status: "COMPLETED", priceAtBooking: "45.00", completedAt: iso(nowPlus(-20)) }),
      appointment({ idAppointment: I.apptPending, branchServiceId: I.bsVaccine, startsAt: nowPlus(3), status: "PENDING", priceAtBooking: "45.00", confirmationExpiresAt: iso(nowPlus(2)), notes: "Annual vaccine" }),
      appointment({ idAppointment: I.apptUpcoming, branchServiceId: I.bsConsult, startsAt: nowPlus(5, 14), status: "CONFIRMED", priceAtBooking: "85.00" }),
    ],
    records: [
      record(I.record, I.apptDone, -10, { observations: "Healthy and active.", diagnosis: "Routine check-up", treatment: "None required", recommendations: "Return in 12 months" }),
      record(randomUUID(), I.apptDone2, -20, { observations: "Vaccine given without issues.", diagnosis: "Annual vaccination", treatment: "Rabies booster", recommendations: "Repeat next year" }),
    ],
    reviews: [{ idReview: randomUUID(), appointmentId: I.apptDone, rating: 5, comment: "Wonderful care for Luna!", status: "PENDING", createdAt: iso(nowPlus(-9)) }],
    notifications: [
      { idNotification: randomUUID(), userId: I.customer, type: "APPOINTMENT_CONFIRMED", title: "Appointment confirmed", message: "Your visit for Luna is confirmed.", isRead: false, createdAt: iso(nowPlus(-1)) },
      { idNotification: randomUUID(), userId: I.customer, type: "SYSTEM", title: "Welcome to CONVET", message: "Thanks for joining us.", isRead: false, createdAt: iso(nowPlus(-2)) },
    ],
  };
}

/** Replaces the whole database with the seed data (called at start-up and by `POST /__reset`). */
export function seed() {
  const branch = { idBranch: I.branch, name: "CONVET Savaneta", slug: "savaneta", address: "Savaneta 123", city: "Savaneta", department: "Aruba", phone: "+297 593 2211", email: "info@convet.aw", isActive: true, timeZone: "America/Aruba" };
  store.db = { branch, ...catalog(), ...people(), ...visits() };
}
