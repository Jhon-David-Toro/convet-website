"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { Calendar } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { Textarea } from "@/components/ui/Textarea";

import { CANCEL_MODAL } from "../CustomerAppointments.constants";
import type { CancelModalProps } from "../CustomerAppointments.types";
import { cancelDescription, rescheduleHref } from "../CustomerAppointments.utils";

/**
 * Dialog that offers to reschedule before cancelling. The customer must provide a
 * reason (required by the backend) before confirming the cancellation.
 *
 * @param props Props of the component, see {@link CancelModalProps}.
 * @param props.appointment Appointment being cancelled; the dialog is closed without one.
 * @param props.onClose Closes the dialog without cancelling.
 * @param props.onConfirm Called with the cancellation reason when the customer confirms.
 * @returns The rendered element.
 */
export function CancelModal({
  appointment,
  onClose,
  onConfirm,
  cancelling = false,
}: CancelModalProps) {
  const [reason, setReason] = useState("");

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      icon={Calendar}
      iconTone="info"
      title={CANCEL_MODAL.title}
      description={appointment ? cancelDescription(appointment) : undefined}
      actions={
        <>
          <Textarea
            label="Reason for cancellation"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Why are you cancelling?"
            required
          />
          <Button type="button" variant="tertiary" onClick={onClose}>
            Keep appointment
          </Button>
          <Button
            type="button"
            variant="accent"
            onClick={() => onConfirm(reason)}
            disabled={!reason.trim() || cancelling}
          >
            {cancelling ? "Cancelling…" : CANCEL_MODAL.confirm}
          </Button>
          {appointment && (
            <Button href={rescheduleHref(appointment)}>
              {CANCEL_MODAL.reschedule}
            </Button>
          )}
        </>
      }
    />
  );
}
