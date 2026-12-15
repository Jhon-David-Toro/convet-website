"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { useToast } from "@/components/ui/Toast";

import {
  APPOINTMENTS_HREF,
  CANCEL_PARAM,
  CANCELLED_MESSAGE,
} from "../CustomerAppointments.constants";
import type { CancelFlowState, UseCancelFlowParams } from "../CustomerAppointments.types";

/**
 * Cancel dialog of an appointment: which appointment is being cancelled (it comes from the
 * `?cancel=` query), closing the dialog, and confirming, which calls the backend to cancel
 * the appointment for real. There is no local Undo: once the backend confirms, the
 * cancellation is permanent.
 *
 * @param params Parameters of the hook, see {@link UseCancelFlowParams}.
 * @param params.groups Appointments by tab.
 * @param params.onCancel Calls the backend to cancel an appointment and returns whether it succeeded.
 * @returns The appointment being cancelled and the functions that close or confirm.
 */
export function useCancelFlow({
  groups,
  onCancel,
}: UseCancelFlowParams): CancelFlowState {
  const router = useRouter();
  const { toast } = useToast();
  const id = useSearchParams().get(CANCEL_PARAM);
  const target = groups.upcoming.find((appointment) => appointment.id === id);

  /** Closes the dialog by removing the appointment from the address. */
  function close() {
    router.replace(APPOINTMENTS_HREF);
  }

  /** Cancels the appointment on the backend. Returns true when the backend confirmed it. */
  async function confirm(reason: string): Promise<boolean> {
    if (!target) return false;
    const ok = await onCancel(target.id, reason);
    if (ok) {
      close();
      toast({ message: CANCELLED_MESSAGE, tone: "success" });
    }
    return ok;
  }

  return { target, close, confirm };
}
