import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const rescheduleMock = vi.fn();
const replace = vi.fn();

vi.mock("@/app/app/(portal)/appointments/actions", () => ({
  rescheduleAppointmentAction: (...args: unknown[]) => rescheduleMock(...args),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams("reschedule=apt-1"),
}));

import { useRescheduleFlow } from "./useRescheduleFlow";
import type { CustomerAppointment } from "@/lib/customer/customer.types";
import type { RescheduleFlowState, UseRescheduleFlowParams } from "../CustomerAppointments.types";
import { ToastProvider } from "@/components/ui/Toast";

const APPOINTMENT: CustomerAppointment = {
  id: "apt-1",
  iso: "2026-10-09T09:30:00-04:00",
  startTime: "9:30 AM",
  vetId: "vet-1",
  serviceId: "bs-1",
  branchId: "branch-1",
  status: "upcoming",
  month: "Oct",
  day: "09",
  weekday: "Fri",
  service: "Rabies booster",
  time: "9:30 AM · 20 min",
  pet: "Luna",
  vet: "Dr. Shirley Lopez",
  location: "Main clinic",
};

function renderUseRescheduleFlow(params: UseRescheduleFlowParams): RescheduleFlowState {
  let result: RescheduleFlowState | undefined;
  function Probe() {
    result = useRescheduleFlow(params);
    return null;
  }
  render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );
  return result!;
}

describe("useRescheduleFlow", () => {
  beforeEach(() => {
    rescheduleMock.mockReset();
    replace.mockReset();
  });

  it("calls onReschedule with the appointment id and dto on confirm", async () => {
    rescheduleMock.mockResolvedValue(APPOINTMENT);
    const flow = renderUseRescheduleFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onReschedule: rescheduleMock,
    });
    const updated = await flow.confirm("2026-10-10T10:00:00-04:00");
    expect(updated).toEqual(APPOINTMENT);
    expect(rescheduleMock).toHaveBeenCalledWith("apt-1", {
      startsAt: "2026-10-10T10:00:00-04:00",
      branchId: "branch-1",
      veterinarianId: "vet-1",
    });
  });

  it("returns false and does not call onReschedule when there is no target", async () => {
    rescheduleMock.mockResolvedValue(APPOINTMENT);
    const flow = renderUseRescheduleFlow({
      groups: { upcoming: [], past: [], cancelled: [] },
      onReschedule: rescheduleMock,
    });
    const ok = await flow.confirm("2026-10-10T10:00:00-04:00");
    expect(ok).toBe(false);
    expect(rescheduleMock).not.toHaveBeenCalled();
  });

  it("returns false when the backend reports failure and does not close", async () => {
    rescheduleMock.mockResolvedValue(false);
    const flow = renderUseRescheduleFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onReschedule: rescheduleMock,
    });
    const ok = await flow.confirm("2026-10-10T10:00:00-04:00");
    expect(ok).toBe(false);
    expect(rescheduleMock).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it("closes the router on success", async () => {
    rescheduleMock.mockResolvedValue(APPOINTMENT);
    const flow = renderUseRescheduleFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onReschedule: rescheduleMock,
    });
    await flow.confirm("2026-10-10T10:00:00-04:00");
    expect(replace).toHaveBeenCalledWith("/app/appointments");
  });
});
