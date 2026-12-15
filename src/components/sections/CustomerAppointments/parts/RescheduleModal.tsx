"use client";

import { useCallback, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Calendar";
import { Clock } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";

import { getRescheduleAvailabilityAction } from "@/app/app/(portal)/appointments/actions";
import type { ActionResult } from "@/lib/api/api.types";
import type { AvailabilityDto } from "@/lib/api/appointments.contract";
import { RESCHEDULE_MODAL } from "../CustomerAppointments.constants";
import type { RescheduleModalProps } from "../CustomerAppointments.types";
import { formatArubaDate } from "../CustomerAppointments.utils";

function RescheduleSlotButton({
  startsAt,
  isSelected,
  onClick,
}: {
  startsAt: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  const localTime = new Date(startsAt).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "America/Aruba",
  });
  return (
    <Button
      type="button"
      variant={isSelected ? "accent" : "tertiary"}
      size="small"
      onClick={onClick}
    >
      {localTime}
    </Button>
  );
}

function RescheduleSlotsSection({
  date,
  time,
  slots,
  slotsLoading,
  slotsError,
  onTimeChange,
}: {
  date: string;
  time: string;
  slots: string[];
  slotsLoading: boolean;
  slotsError: string | null;
  onTimeChange: (startsAt: string) => void;
}) {
  if (!date || slotsLoading) return null;
  return (
    <>
      <label className="block text-sm font-medium text-muted-foreground mb-2">
        Available times on {formatArubaDate(date).weekday}, {date}
      </label>
      <div className="grid grid-cols-3 gap-2 max-h-64 overflow-y-auto">
        {slots.length === 0 && (
          <p className="text-sm text-muted-foreground col-span-3">
            No available times this day.
          </p>
        )}
        {slots.map((startsAt) => (
          <RescheduleSlotButton
            key={startsAt}
            startsAt={startsAt}
            isSelected={time === startsAt}
            onClick={() => onTimeChange(startsAt)}
          />
        ))}
      </div>
      {slotsError && (
        <p className="text-sm text-destructive mb-4">{slotsError}</p>
      )}
    </>
  );
}

/**
 * Dialog that reschedules an appointment to a new day and time. The customer picks a
 * day and an available time; the backend validates the slot and persists the change.
 *
 * @param props Props of the component, see {@link RescheduleModalProps}.
 * @param props.appointment Appointment being rescheduled; the dialog is closed without one.
 * @param props.onClose Closes the dialog without rescheduling.
 * @param props.onConfirm Called with the new start instant when the customer confirms.
 * @returns The rendered element.
 */
export function RescheduleModal({
  appointment,
  onClose,
  onConfirm,
  rescheduling = false,
}: RescheduleModalProps) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);

  const loadSlots = useCallback(
    async (iso: string) => {
      if (!appointment) return;
      setSlotsLoading(true);
      setSlotsError(null);
      const result: ActionResult<AvailabilityDto> = await getRescheduleAvailabilityAction(
        appointment.branchId,
        appointment.vetId,
        iso,
      );
      setSlotsLoading(false);
      if (result.ok) {
        setSlots(result.data.availableSlots.map((slot) => slot.startsAt));
      } else {
        setSlotsError(result.message ?? "Could not load available times.");
      }
    },
    [appointment],
  );

  const handleDateChange = (dateValue: Date) => {
    const iso = dateValue.toISOString().slice(0, 10);
    setDate(iso);
    setTime("");
    setSlotsError(null);
    loadSlots(iso);
  };

  const handleTimeChange = (startsAt: string) => {
    setTime(startsAt);
    setSlotsError(null);
  };

  const handleConfirm = () => {
    if (!appointment || !time) return;
    onConfirm(time);
  };

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      icon={Clock}
      iconTone="info"
      title={RESCHEDULE_MODAL.title}
      description={
        appointment
          ? RESCHEDULE_MODAL.description(
              appointment.pet,
              appointment.service,
              appointment.location,
              appointment.startTime,
            )
          : undefined
      }
      actions={
        <>
          {appointment ? (
            <>
              <Calendar value={date ? new Date(`${date}T00:00:00Z`) : undefined} onSelect={handleDateChange} minDate={new Date()} />
              <RescheduleSlotsSection
                date={date}
                time={time}
                slots={slots}
                slotsLoading={slotsLoading}
                slotsError={slotsError}
                onTimeChange={handleTimeChange}
              />
            </>
          ) : null}
          <Button type="button" variant="tertiary" onClick={onClose}>
            Keep current time
          </Button>
          <Button
            type="button"
            variant="accent"
            onClick={handleConfirm}
            disabled={!time || rescheduling || slotsLoading}
          >
            {rescheduling ? "Moving…" : RESCHEDULE_MODAL.confirm}
          </Button>
        </>
      }
    />
  );
}
