import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cancelMock = vi.fn();
const replace = vi.fn();

vi.mock("@/app/app/(portal)/appointments/actions", () => ({
  cancelAppointmentAction: (...args: unknown[]) => cancelMock(...args),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams("cancel=apt-1"),
}));

import { useCancelFlow } from "./useCancelFlow";
import type { CancelFlowState, UseCancelFlowParams } from "../CustomerAppointments.types";
import type { CustomerAppointment } from "@/lib/customer/customer.types";
import { ToastProvider } from "@/components/ui/Toast";

const APPOINTMENT = {
  id: "apt-1",
  iso: "2026-10-09T09:30:00-04:00",
  startTime: "9:30 AM",
  vetId: "vet-1",
  serviceId: "bs-1",
  status: "upcoming",
  month: "Oct",
  day: "09",
  weekday: "Fri",
  service: "Rabies booster",
  time: "9:30 AM · 20 min",
  pet: "Luna",
  vet: "Dr. Shirley Lopez",
  location: "Main clinic",
} as CustomerAppointment;

function renderUseCancelFlow(params: UseCancelFlowParams): CancelFlowState {
  let result: CancelFlowState | undefined;
  function Probe() {
    result = useCancelFlow(params);
    return null;
  }
  render(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );
  return result!;
}

describe("useCancelFlow", () => {
  beforeEach(() => {
    cancelMock.mockReset();
    replace.mockReset();
  });

  it("calls onCancel with the appointment id and reason on confirm", async () => {
    cancelMock.mockResolvedValue(true);
    const flow = renderUseCancelFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onCancel: cancelMock,
    });
    const ok = await flow.confirm("Changed plans");
    expect(ok).toBe(true);
    expect(cancelMock).toHaveBeenCalledWith("apt-1", "Changed plans");
  });

  it("returns false and does not call onCancel when there is no target", async () => {
    cancelMock.mockResolvedValue(true);
    const flow = renderUseCancelFlow({
      groups: { upcoming: [], past: [], cancelled: [] },
      onCancel: cancelMock,
    });
    const ok = await flow.confirm("Changed plans");
    expect(ok).toBe(false);
    expect(cancelMock).not.toHaveBeenCalled();
  });

  it("returns false when the backend reports failure and does not close", async () => {
    cancelMock.mockResolvedValue(false);
    const flow = renderUseCancelFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onCancel: cancelMock,
    });
    const ok = await flow.confirm("Changed plans");
    expect(ok).toBe(false);
    expect(cancelMock).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it("closes the router on success", async () => {
    cancelMock.mockResolvedValue(true);
    const flow = renderUseCancelFlow({
      groups: { upcoming: [APPOINTMENT], past: [], cancelled: [] },
      onCancel: cancelMock,
    });
    await flow.confirm("Changed plans");
    expect(replace).toHaveBeenCalledWith("/app/appointments");
  });
});
