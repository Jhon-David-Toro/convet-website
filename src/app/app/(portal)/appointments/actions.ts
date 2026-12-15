"use server";

import { revalidatePath } from "next/cache";

import { runAction } from "@/lib/api/api.guard";
import type { ActionResult } from "@/lib/api/api.types";
import type { AppointmentDto } from "@/lib/api/appointments.contract";
import { cancelAppointment, getAvailability, rescheduleAppointment } from "@/lib/api/appointments.api";
import { requireRole } from "@/lib/auth/auth.access";
import { CUSTOMER_APPOINTMENTS_HREF } from "@/lib/customer/customer.paths.constants";

const MAX_REASON_LENGTH = 500;

/**
 * Server Action that cancels an appointment on the backend. Runs server-side so the
 * session cookie reaches the backend and the token never reaches the browser.
 *
 * @param idAppointment Id of the appointment to cancel.
 * @param reason Cancellation reason required by the backend.
 * @returns Success, or a safe error with the message the backend reported.
 */
export async function cancelAppointmentAction(
  idAppointment: string,
  reason: string,
): Promise<ActionResult> {
  await requireRole(["CUSTOMER"]);

  const trimmed = reason.trim();
  if (!trimmed || trimmed.length > MAX_REASON_LENGTH) {
    return {
      ok: false,
      kind: "validation",
      message: "A cancellation reason is required and must not exceed 500 characters.",
    };
  }

  const result = await runAction(() =>
    cancelAppointment(idAppointment, { reason: trimmed }),
  );
  if (!result.ok) return result;

  revalidatePath(CUSTOMER_APPOINTMENTS_HREF);
  return { ok: true, data: undefined };
}

/**
 * Available slots of a veterinarian in a branch on one day, for rescheduling.
 * Reuses the existing `getAvailability` endpoint (same contract).
 *
 * @param branchId Id of the branch.
 * @param veterinarianId Id of the veterinarian.
 * @param date Day as `YYYY-MM-DD`.
 * @returns The free slots, or a safe error.
 */
export async function getRescheduleAvailabilityAction(
  branchId: string,
  veterinarianId: string,
  date: string,
) {
  await requireRole(["CUSTOMER"]);
  return runAction(() => getAvailability({ branchId, veterinarianId, date }));
}

/**
 * Server Action that reschedules an appointment on the backend. Runs server-side so the
 * session cookie reaches the backend and the token never reaches the browser.
 *
 * @param idAppointment Id of the appointment to reschedule.
 * @param dto New start instant, branch and veterinarian.
 * @returns Success, or a safe error with the message the backend reported.
 */
export async function rescheduleAppointmentAction(
  idAppointment: string,
  dto: { startsAt: string; branchId: string; veterinarianId: string },
): Promise<ActionResult<AppointmentDto>> {
  await requireRole(["CUSTOMER"]);

  const result = await runAction(() =>
    rescheduleAppointment(idAppointment, dto),
  );
  if (!result.ok) return result;

  revalidatePath(CUSTOMER_APPOINTMENTS_HREF);
  return result;
}
