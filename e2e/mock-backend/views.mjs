import { omit } from "./http.mjs";
import { db } from "./store.mjs";

/** Mappers from table rows to the shapes the backend answers with. */

export const authUser = (u) => ({ idUser: u.idUser, firstName: u.firstName, lastName: u.lastName, email: u.email, role: u.role });

export const publicUser = (u) => ({ ...authUser(u), mobileNumber: u.mobileNumber, whatsappReminders: u.whatsappReminders, createdAt: u.createdAt });

export const staffUser = (staff) => db().users.find((u) => u.idUser === staff.userId);

export const userById = (id) => db().users.find((u) => u.idUser === id);

export const petById = (id) => db().pets.find((p) => p.idPet === id);

export const appointmentById = (id) => db().appointments.find((a) => a.idAppointment === id);

export const branchServiceById = (id) => db().branchServices.find((bs) => bs.idBranchService === id);

export const pricesOf = (bs) => db().prices.filter((p) => p.branchServiceId === bs.idBranchService);

/**
 * A service with its category.
 *
 * @param service Service row.
 * @returns The service view.
 */
export function serviceView(service) {
  return { ...service, category: db().categories.find((c) => c.idCategory === service.categoryId) };
}

/**
 * The service of a branch service, with category.
 *
 * @param bs Branch service row.
 * @returns The service view.
 */
export function serviceOf(bs) {
  return serviceView(db().services.find((s) => s.idService === bs.serviceId));
}

/**
 * A medical record as the list (and, with `detail`, the detail) endpoint shows it.
 *
 * @param record Medical record row.
 * @param detail Add the ids and the pet.
 * @returns The record view.
 */
export function recordView(record, detail = false) {
  const appt = appointmentById(record.appointmentId);
  const vetUser = staffUser(db().staff.find((s) => s.idStaff === record.veterinarianId));
  const base = {
    idMedicalRecord: record.idMedicalRecord, petId: record.petId, observations: record.observations, diagnosis: record.diagnosis,
    treatment: record.treatment, recommendations: record.recommendations, createdAt: record.createdAt,
    veterinarian: { user: { firstName: vetUser.firstName, lastName: vetUser.lastName } },
    appointment: {
      idAppointment: appt.idAppointment, startsAt: appt.startsAt, completedAt: appt.completedAt ?? appt.startsAt, branch: { name: db().branch.name },
      branchService: { service: { name: serviceOf(branchServiceById(appt.branchServiceId)).name } },
    },
  };
  if (!detail) return base;
  const pet = petById(record.petId);
  return { ...base, appointmentId: record.appointmentId, veterinarianId: record.veterinarianId, pet: { idPet: pet.idPet, name: pet.name, ownerId: pet.ownerId } };
}

function reviewAppointment(appt, withCustomer) {
  const pet = petById(appt.petId);
  const bs = branchServiceById(appt.branchServiceId);
  const base = {
    idAppointment: appt.idAppointment, startsAt: appt.startsAt, completedAt: appt.completedAt ?? appt.startsAt,
    pet: { idPet: pet.idPet, name: pet.name, species: pet.species },
    branch: { idBranch: db().branch.idBranch, name: db().branch.name, city: db().branch.city },
    branchService: { service: { idService: bs.serviceId, name: serviceOf(bs).name } },
  };
  if (!withCustomer) return base;
  const c = userById(appt.customerId);
  return { ...base, customer: { idUser: c.idUser, firstName: c.firstName, lastName: c.lastName, email: c.email } };
}

function publicReview(review, appt) {
  const v = reviewAppointment(appt, true);
  return {
    idReview: review.idReview, rating: review.rating, comment: review.comment, createdAt: review.createdAt,
    appointment: { pet: { name: v.pet.name, species: v.pet.species }, branch: { name: v.branch.name, city: v.branch.city }, branchService: { service: { name: v.branchService.service.name } }, customer: { firstName: v.customer.firstName } },
  };
}

/**
 * A review for one audience.
 *
 * @param review Review row.
 * @param mode `public`, `mine` (the author) or `admin` (adds the customer).
 * @returns The review view.
 */
export function reviewView(review, mode) {
  const appt = appointmentById(review.appointmentId);
  if (mode === "public") return publicReview(review, appt);
  return { ...omit(review, "appointmentId"), appointment: reviewAppointment(appt, mode === "admin") };
}
