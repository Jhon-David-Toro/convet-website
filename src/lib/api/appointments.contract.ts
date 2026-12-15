import { z } from "zod";

import { decimal, optionalText } from "./api.contract";

export const APPOINTMENT_STATUSES = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED", "REJECTED", "EXPIRED"] as const;

/** Answer of `GET /appointments/availability`: free 20-minute slots of a vet in a branch on one day. */
export const availabilitySchema = z.object({
  branchId: z.string(),
  veterinarianId: z.string(),
  date: z.string(),
  timeZone: z.string(),
  availableSlots: z.array(z.object({ startsAt: z.string(), localTime: z.string() })),
});

/** Appointment as `POST /appointments` sends it: the bare row, `PENDING` until the clinic confirms it. */
export const appointmentSchema = z.object({
  idAppointment: z.string(),
  customerId: z.string(),
  petId: z.string(),
  branchId: z.string(),
  branchServiceId: z.string(),
  veterinarianId: z.string(),
  startsAt: z.string(),
  endsAt: optionalText,
  status: z.enum(APPOINTMENT_STATUSES),
  priceAtBooking: decimal,
  confirmationExpiresAt: optionalText,
  notes: optionalText,
});

export type AvailabilityDto = z.infer<typeof availabilitySchema>;

export type AppointmentDto = z.infer<typeof appointmentSchema>;

/** Appointment history item as `GET /appointments/:id/history` sends it. */
export const appointmentHistorySchema = z.object({
  idAppointmentHistory: z.string(),
  appointmentId: z.string(),
  performedByUserId: optionalText,
  action: z.enum([
    "CREATED",
    "CONFIRMED",
    "REJECTED",
    "RESCHEDULED",
    "STARTED",
    "COMPLETED",
    "CANCELLED",
    "EXPIRED",
    "VETERINARIAN_CHANGED",
    "END_TIME_CHANGED",
  ]),
  previousData: z.unknown().nullish(),
  newData: z.unknown().nullish(),
  reason: optionalText,
  createdAt: z.string(),
});

export type AppointmentHistoryDto = z.infer<typeof appointmentHistorySchema>;

/** List of appointments, as `GET /appointments/mine`, `/customer/:id` and `/branch/:id` send it. */
export const appointmentListSchema = z.array(appointmentSchema);

export type AppointmentListDto = z.infer<typeof appointmentListSchema>;

/** Query of `GET /appointments/availability`. `veterinarianId` is the `idStaff` of the vet; `date` is `YYYY-MM-DD`. */
export type AvailabilityQuery = { branchId: string; veterinarianId: string; date: string };

/** Query of `GET /appointments/branch/:id`. `date` is `YYYY-MM-DD`; `status` is an appointment status. */
export type GetBranchAppointmentsDto = {
  date?: string;
  status?: (typeof APPOINTMENT_STATUSES)[number];
};

/**
 * Body of `POST /appointments` and `POST /appointments/customer/:customerId`. `branchServiceId` is the service **in the branch**, and
 * `startsAt` must be one of the `availableSlots[].startsAt` values, sent back unchanged (it carries the time zone).
 */
export type CreateAppointmentDto = {
  petId: string;
  branchId: string;
  branchServiceId: string;
  veterinarianId: string;
  startsAt: string;
  notes?: string;
};

/** Body of `PATCH /appointments/:id/confirm`. Requires an ISO end time with timezone. */
export type ConfirmAppointmentDto = {
  endsAt: string;
};

/** Body of `PATCH /appointments/:id/reject`. Requires a non-empty reason. */
export type RejectAppointmentDto = {
  reason: string;
};

/** Body of `PATCH /appointments/:id/cancel`. Requires a non-empty reason. */
export type CancelAppointmentDto = {
  reason: string;
};

/** Body of `PATCH /appointments/:id/complete`. All clinical fields are optional. */
export type CompleteAppointmentDto = {
  observations?: string;
  diagnosis?: string;
  treatment?: string;
  recommendations?: string;
};

/** Body of `PATCH /appointments/:id/reschedule`. Requires a new start, branch and veterinarian. */
export type RescheduleAppointmentDto = {
  startsAt: string;
  branchId: string;
  veterinarianId: string;
};

/** Body of `PATCH /appointments/:id/veterinarian`. Requires the new veterinarian id. */
export type ChangeVeterinarianDto = {
  veterinarianId: string;
};

export const APPOINTMENT_ENDPOINTS = {
  availability: "/appointments/availability",
  create: "/appointments",
  createForCustomer: (customerId: string) => `/appointments/customer/${encodeURIComponent(customerId)}`,
  mine: "/appointments/mine",
  customer: (customerId: string) => `/appointments/customer/${encodeURIComponent(customerId)}`,
  branch: (branchId: string) => `/appointments/branch/${encodeURIComponent(branchId)}`,
  detail: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}`,
  history: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/history`,
  confirm: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/confirm`,
  reject: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/reject`,
  cancel: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
  start: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/start`,
  complete: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/complete`,
  reschedule: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/reschedule`,
  veterinarian: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/veterinarian`,
} as const;
