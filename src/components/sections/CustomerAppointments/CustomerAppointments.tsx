"use client";

import { useState } from "react";

import { Loading } from "@/components/ui/Loading";
import { EmptyState } from "@/components/ui/EmptyState";
import { AlertTriangle } from "@/components/ui/Icon";

import { cancelAppointmentAction, rescheduleAppointmentAction } from "@/app/app/(portal)/appointments/actions";
import { updateRescheduledAppointment } from "@/lib/api/appointments-to-customer.mapper";
import type { CustomerAppointment } from "@/lib/customer/customer.types";
import type { AppointmentTab, CustomerAppointmentsProps } from "./CustomerAppointments.types";
import { defaultGroups } from "./CustomerAppointments.utils";
import { useAppointments } from "./hooks/useAppointments";
import { useCancelFlow } from "./hooks/useCancelFlow";
import { useRescheduleFlow } from "./hooks/useRescheduleFlow";
import { AppointmentList } from "./parts/AppointmentList";
import { AppointmentTabs } from "./parts/AppointmentTabs";
import { AppointmentsHeader } from "./parts/AppointmentsHeader";
import { CancelModal } from "./parts/CancelModal";
import { ChangeAlert } from "./parts/ChangeAlert";
import { RescheduleModal } from "./parts/RescheduleModal";
import styles from "./CustomerAppointments.module.scss";

/**
 * Appointments page: title with the booking button, tabs by state, the appointments of the selected tab, the 24-hour notice and the
 * cancel/reschedule dialogs (opened by `?cancel=<id>` and `?reschedule=<id>`).
 * Cancelling or rescheduling calls the backend for real; the interface only
 * reflects the change after the backend confirms it.
 *
 * @param props Props of the component, see {@link CustomerAppointmentsProps}.
 * @param props.groups Appointments of every tab; by default the ones of the customer.
 * @param props.error Error returned by the backend when loading the appointments.
 * @param props.loading Whether the appointments are still being loaded.
 * @returns The rendered element.
 */
export function CustomerAppointments({
  groups: initial = defaultGroups(),
  error,
  loading,
}: CustomerAppointmentsProps) {
  const [tab, setTab] = useState<AppointmentTab>("upcoming");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const state = useAppointments(initial);
  const cancelFlow = useCancelFlow({
    groups: state.groups,
    onCancel: async (id: string, reason: string): Promise<boolean> => {
      setCancelling(true);
      setCancelError(null);
      const result = await cancelAppointmentAction(id, reason);
      setCancelling(false);
      if (!result.ok) {
        setCancelError(result.message ?? "Could not cancel the appointment. Try again.");
        return false;
      }
      state.cancel(id);
      return true;
    },
  });
  const rescheduleFlow = useRescheduleFlow({
    groups: state.groups,
    onReschedule: async (id: string, dto: { startsAt: string; branchId: string; veterinarianId: string }): Promise<CustomerAppointment | false> => {
      setRescheduling(true);
      setRescheduleError(null);
      const result = await rescheduleAppointmentAction(id, dto);
      setRescheduling(false);
      if (!result.ok) {
        setRescheduleError(result.message ?? "Could not reschedule the appointment. Try again.");
        return false;
      }
      const existing = state.groups.upcoming.find((a) => a.id === id);
      if (!existing) return false;
      return updateRescheduledAppointment(existing, result.data);
    },
  });

  if (loading) {
    return <Loading>Loading your appointments…</Loading>;
  }

  if (error) {
    return (
      <div className={styles.page}>
        <AppointmentsHeader />
        <EmptyState
          icon={AlertTriangle}
          title="Could not load your appointments"
          message={error.message ?? "Try again later."}
        />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <AppointmentsHeader />
      {cancelError && (
        <div className={styles.cancelError}>
          <p>{cancelError}</p>
          <button type="button" onClick={() => setCancelError(null)}>
            Dismiss
          </button>
        </div>
      )}
      {rescheduleError && (
        <div className={styles.cancelError}>
          <p>{rescheduleError}</p>
          <button type="button" onClick={() => setRescheduleError(null)}>
            Dismiss
          </button>
        </div>
      )}
      <AppointmentTabs groups={state.groups} tab={tab} onChange={setTab} />
      <AppointmentList
        tab={tab}
        appointments={state.groups[tab]}
        onReschedule={(appointment) => rescheduleFlow.open(appointment)}
      />
      <ChangeAlert />
      <CancelModal
        appointment={cancelFlow.target}
        onClose={cancelFlow.close}
        onConfirm={async (reason: string) => {
          await cancelFlow.confirm(reason);
        }}
        cancelling={cancelling}
      />
      <RescheduleModal
        appointment={rescheduleFlow.target}
        onClose={rescheduleFlow.close}
        onConfirm={async (startsAt: string) => {
          const updated = await rescheduleFlow.confirm(startsAt);
          if (updated) {
            state.reschedule(updated);
          }
        }}
        rescheduling={rescheduling}
      />
    </div>
  );
}
