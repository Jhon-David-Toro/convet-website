"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { useToast } from "@/components/ui/Toast";

import {
  APPOINTMENTS_HREF,
  RESCHEDULE_PARAM,
  RESCHEDULED_MESSAGE,
} from "../CustomerAppointments.constants";
import type { CustomerAppointment } from "@/lib/customer/customer.types";
import type { RescheduleFlowState, UseRescheduleFlowParams } from "../CustomerAppointments.types";

/**
 * Reschedule dialog of an appointment: which appointment is being moved (it comes from the
 * `?reschedule=` query), opening/closing the dialog, and confirming, which calls the backend
 * to reschedule the appointment for real.
 *
 * @param params Parameters of the hook, see {@link UseRescheduleFlowParams}.
 * @param params.groups Appointments by tab.
 * @param params.onReschedule Calls the backend to reschedule an appointment and returns whether it succeeded.
 * @returns The appointment being rescheduled and the functions that open, close or confirm.
 */
export function useRescheduleFlow({
  groups,
  onReschedule,
}: UseRescheduleFlowParams): RescheduleFlowState {
  const router = useRouter();
  const { toast } = useToast();
  const id = useSearchParams().get(RESCHEDULE_PARAM);
  const target = groups.upcoming.find((appointment) => appointment.id === id);

  /** Opens the dialog by adding the appointment to the address. */
  function open(appointment: CustomerAppointment) {
    router.replace(`${APPOINTMENTS_HREF}?${RESCHEDULE_PARAM}=${appointment.id}`);
  }

  /** Closes the dialog by removing the appointment from the address. */
  function close() {
    router.replace(APPOINTMENTS_HREF);
  }

  /** Reschedules the appointment on the backend. Returns the updated appointment when the backend confirmed it, or false otherwise. */
  async function confirm(startsAt: string): Promise<CustomerAppointment | false> {
    if (!target) return false;
    const updated = await onReschedule(target.id, {
      startsAt,
      branchId: target.branchId,
      veterinarianId: target.vetId,
    });
    if (updated) {
      close();
      toast({ message: RESCHEDULED_MESSAGE, tone: "success" });
    }
    return updated;
  }

  return { target, open, close, confirm };
}
