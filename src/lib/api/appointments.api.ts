import "server-only";

import { z } from "zod";

import { apiRequest } from "./api.client";
import {
  APPOINTMENT_ENDPOINTS,
  appointmentHistorySchema,
  appointmentListSchema,
  appointmentSchema,
  availabilitySchema,
} from "./appointments.contract";
import type {
  AppointmentDto,
  AppointmentHistoryDto,
  AppointmentListDto,
  AvailabilityDto,
  AvailabilityQuery,
  ChangeVeterinarianDto,
  CompleteAppointmentDto,
  ConfirmAppointmentDto,
  CreateAppointmentDto,
  CancelAppointmentDto,
  GetBranchAppointmentsDto,
  RejectAppointmentDto,
  RescheduleAppointmentDto,
} from "./appointments.contract";
import { compactNotes } from "./appointments.mappers";

/**
 * Free times of a vet in a branch on one day. Any signed-in user can ask.
 *
 * @param query Branch, vet (`idStaff`) and day (`YYYY-MM-DD`).
 * @returns The slots, with their start in UTC and the local time to show.
 * @throws {ApiError} `not-found` when the branch or the vet is inactive, or the vet does not work there that day.
 */
export async function getAvailability(query: AvailabilityQuery): Promise<AvailabilityDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.availability, { query, schema: availabilitySchema });
}

/**
 * Asks for an appointment as the signed-in customer. It stays `PENDING` until the clinic confirms it.
 *
 * @param dto Pet, branch, service of the branch, vet, slot and notes.
 * @returns The appointment request.
 * @throws {ApiError} `validation` when the slot was taken meanwhile or the service has no price; `not-found` for inactive data.
 */
export async function createAppointment(dto: CreateAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.create, { method: "POST", body: compactNotes(dto), schema: appointmentSchema });
}

/**
 * Books an appointment for a customer (staff and admin).
 *
 * @param customerId Id of the customer user.
 * @param dto Pet, branch, service of the branch, vet, slot and notes.
 * @returns The appointment request.
 * @throws {ApiError} `not-found` when the user is not a customer.
 */
export async function createAppointmentForCustomer(customerId: string, dto: CreateAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.createForCustomer(customerId), { method: "POST", body: compactNotes(dto), schema: appointmentSchema });
}

/**
 * Appointments of the signed-in customer.
 *
 * @returns The appointments, newest first.
 * @throws {ApiError} `forbidden` for non-customers.
 */
export async function getMyAppointments(): Promise<AppointmentListDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.mine, { schema: appointmentListSchema });
}

/**
 * Appointments of a customer (staff and admin). Staff only sees appointments in branches they can access.
 *
 * @param customerId Id of the customer user.
 * @returns The appointments, newest first.
 * @throws {ApiError} `forbidden` for customers; `not-found` for an unknown customer.
 */
export async function getCustomerAppointments(customerId: string): Promise<AppointmentListDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.customer(customerId), { schema: appointmentListSchema });
}

/**
 * Appointments of a branch (staff and admin).
 *
 * @param branchId Id of the branch.
 * @param filters Optional `date` (`YYYY-MM-DD`) and `status` filters.
 * @returns The appointments, oldest first.
 * @throws {ApiError} `forbidden` without branch access.
 */
export async function getBranchAppointments(branchId: string, filters?: GetBranchAppointmentsDto): Promise<AppointmentListDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.branch(branchId), { query: filters, schema: appointmentListSchema });
}

/**
 * One appointment by id.
 *
 * @param appointmentId Id of the appointment.
 * @returns The appointment with its relations.
 * @throws {ApiError} `forbidden` without access; `not-found` when it does not exist.
 */
export async function getAppointment(appointmentId: string): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.detail(appointmentId), { schema: appointmentSchema });
}

/**
 * History of one appointment.
 *
 * @param appointmentId Id of the appointment.
 * @returns The history events, oldest first.
 * @throws {ApiError} `forbidden` without access; `not-found` when it does not exist.
 */
export async function getAppointmentHistory(appointmentId: string): Promise<AppointmentHistoryDto[]> {
  return apiRequest(APPOINTMENT_ENDPOINTS.history(appointmentId), { schema: z.array(appointmentHistorySchema) });
}

/**
 * Confirms a pending appointment (staff). Sets the end time and status to `CONFIRMED`.
 *
 * @param appointmentId Id of the appointment.
 * @param dto Required end time with timezone.
 * @returns The confirmed appointment.
 * @throws {ApiError} `validation` when the slot is taken or the end time is invalid; `not-found` when it does not exist.
 */
export async function confirmAppointment(appointmentId: string, dto: ConfirmAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.confirm(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}

/**
 * Rejects a pending appointment (staff). Sets status to `REJECTED`.
 *
 * @param appointmentId Id of the appointment.
 * @param dto Required non-empty reason.
 * @returns The rejected appointment.
 * @throws {ApiError} `validation` when the appointment is not pending; `not-found` when it does not exist.
 */
export async function rejectAppointment(appointmentId: string, dto: RejectAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.reject(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}

/**
 * Cancels a pending or confirmed appointment. Sets status to `CANCELLED`.
 *
 * @param appointmentId Id of the appointment.
 * @param dto Required non-empty reason.
 * @returns The cancelled appointment.
 * @throws {ApiError} `validation` when the appointment is not cancellable; `not-found` when it does not exist.
 */
export async function cancelAppointment(appointmentId: string, dto: CancelAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.cancel(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}

/**
 * Starts a confirmed appointment (the assigned veterinarian). Sets status to `IN_PROGRESS`.
 *
 * @param appointmentId Id of the appointment.
 * @returns The started appointment.
 * @throws {ApiError} `forbidden` when the caller is not the veterinarian; `validation` when not confirmable; `not-found` when it does not exist.
 */
export async function startAppointment(appointmentId: string): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.start(appointmentId), { method: "PATCH", schema: appointmentSchema });
}

/**
 * Completes an in-progress appointment (the assigned veterinarian). Creates a medical record and sets status to `COMPLETED`.
 *
 * @param appointmentId Id of the appointment.
 * @param dto Optional clinical texts (observations, diagnosis, treatment, recommendations).
 * @returns The completed appointment.
 * @throws {ApiError} `forbidden` when the caller is not the veterinarian; `validation` when not in progress; `not-found` when it does not exist.
 */
export async function completeAppointment(appointmentId: string, dto: CompleteAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.complete(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}

/**
 * Reschedules an appointment (customer or staff with branch access). Moves the slot to a new time, branch and/or veterinarian.
 *
 * @param appointmentId Id of the appointment.
 * @param dto Required new start, branch and veterinarian.
 * @returns The rescheduled appointment.
 * @throws {ApiError} `validation` when the new slot is taken or invalid; `not-found` when it does not exist.
 */
export async function rescheduleAppointment(appointmentId: string, dto: RescheduleAppointmentDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.reschedule(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}

/**
 * Changes the veterinarian of a pending or confirmed appointment (staff).
 *
 * @param appointmentId Id of the appointment.
 * @param dto Required new veterinarian id.
 * @returns The appointment with the new veterinarian.
 * @throws {ApiError} `validation` when the veterinarian is unavailable; `not-found` when it does not exist.
 */
export async function changeVeterinarian(appointmentId: string, dto: ChangeVeterinarianDto): Promise<AppointmentDto> {
  return apiRequest(APPOINTMENT_ENDPOINTS.veterinarian(appointmentId), { method: "PATCH", body: dto, schema: appointmentSchema });
}
