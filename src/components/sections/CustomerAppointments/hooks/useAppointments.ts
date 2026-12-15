import { useState } from "react";

import type { CustomerAppointment } from "@/lib/customer/customer.types";
import type { AppointmentGroups, AppointmentsState } from "../CustomerAppointments.types";
import { moveAppointment } from "../CustomerAppointments.utils";

/**
 * Appointments of the customer by tab, with the functions that cancel or reschedule one.
 * Cancelling is permanent on the backend, so there is no local Undo or restore.
 * Rescheduling keeps the appointment in its current tab because the backend never
 * changes its status (it only moves the time slot).
 *
 * @param initial Appointments the page starts with.
 * @returns The groups and the functions that cancel or reschedule an appointment.
 */
export function useAppointments(initial: AppointmentGroups): AppointmentsState {
  const [groups, setGroups] = useState(initial);

  return {
    groups,
    cancel: (id: string) =>
      setGroups((current) => moveAppointment(current, id, "upcoming", "cancelled")),
    reschedule: (updated: CustomerAppointment) =>
      setGroups((current) => {
        for (const tab of ["upcoming", "past", "cancelled"] as const) {
          const idx = current[tab].findIndex((a) => a.id === updated.id);
          if (idx !== -1) {
            const next = { ...current };
            next[tab] = [...current[tab]];
            next[tab][idx] = updated;
            return next;
          }
        }
        return current;
      }),
  };
}
