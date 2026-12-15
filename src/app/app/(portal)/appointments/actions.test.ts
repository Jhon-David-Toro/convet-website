import { beforeEach, describe, expect, it, vi } from "vitest";

const { revalidatePath, cancelAppointment, rescheduleAppointment } = vi.hoisted(() => ({ revalidatePath: vi.fn(), cancelAppointment: vi.fn(), rescheduleAppointment: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/lib/auth/auth.access", () => ({ requireRole: vi.fn().mockResolvedValue({}) }));
vi.mock("@/lib/api/appointments.api", () => ({ cancelAppointment, rescheduleAppointment }));

import { ApiError } from "@/lib/api/api.errors";
import { requireRole } from "@/lib/auth/auth.access";

import { cancelAppointmentAction, rescheduleAppointmentAction } from "./actions";

const APPOINTMENT_ID = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  revalidatePath.mockReset();
  cancelAppointment.mockReset();
  vi.mocked(requireRole).mockClear();
});

describe("cancelAppointmentAction", () => {
  it("only lets a customer cancel", async () => {
    cancelAppointment.mockResolvedValue({});
    await cancelAppointmentAction(APPOINTMENT_ID, "Changed plans");
    expect(requireRole).toHaveBeenCalledWith(["CUSTOMER"]);
  });

  it("rejects an empty reason without calling the backend", async () => {
    const result = await cancelAppointmentAction(APPOINTMENT_ID, "");
    expect(result).toMatchObject({ ok: false, kind: "validation" });
    expect(cancelAppointment).not.toHaveBeenCalled();
  });

  it("rejects a reason that is only whitespace without calling the backend", async () => {
    const result = await cancelAppointmentAction(APPOINTMENT_ID, "   ");
    expect(result).toMatchObject({ ok: false, kind: "validation" });
    expect(cancelAppointment).not.toHaveBeenCalled();
  });

  it("sends the trimmed reason and refreshes the appointments page", async () => {
    cancelAppointment.mockResolvedValue({ idAppointment: APPOINTMENT_ID });
    await expect(cancelAppointmentAction(APPOINTMENT_ID, "  Changed plans  ")).resolves.toEqual({ ok: true, data: undefined });
    expect(cancelAppointment).toHaveBeenCalledWith(APPOINTMENT_ID, { reason: "Changed plans" });
    expect(revalidatePath).toHaveBeenCalledWith("/app/appointments");
  });

  it("rejects a reason longer than 500 characters without calling the backend", async () => {
    const longReason = "a".repeat(501);
    const result = await cancelAppointmentAction(APPOINTMENT_ID, longReason);
    expect(result).toMatchObject({ ok: false, kind: "validation" });
    expect(cancelAppointment).not.toHaveBeenCalled();
  });

  it("returns the error the backend reported and does not refresh", async () => {
    cancelAppointment.mockRejectedValue(new ApiError("validation", { status: 400 }));
    const result = await cancelAppointmentAction(APPOINTMENT_ID, "Changed plans");
    expect(result).toMatchObject({ ok: false, kind: "validation", message: expect.any(String) });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("sends the user to sign in when the session expired", async () => {
    cancelAppointment.mockRejectedValue(new ApiError("unauthorized", { status: 401 }));
    await expect(cancelAppointmentAction(APPOINTMENT_ID, "Changed plans")).rejects.toThrow("NEXT_REDIRECT");
  });
});

describe("rescheduleAppointmentAction", () => {
  const NEW_STARTS_AT = "2026-10-10T10:00:00-04:00";

  beforeEach(() => {
    rescheduleAppointment.mockReset();
  });

  it("only lets a customer reschedule", async () => {
    rescheduleAppointment.mockResolvedValue({});
    await rescheduleAppointmentAction(APPOINTMENT_ID, { startsAt: NEW_STARTS_AT, branchId: "branch-1", veterinarianId: "vet-1" });
    expect(requireRole).toHaveBeenCalledWith(["CUSTOMER"]);
  });

  it("calls rescheduleAppointment with the correct dto and refreshes the page", async () => {
    rescheduleAppointment.mockResolvedValue({ idAppointment: APPOINTMENT_ID });
    await expect(rescheduleAppointmentAction(APPOINTMENT_ID, { startsAt: NEW_STARTS_AT, branchId: "branch-1", veterinarianId: "vet-1" })).resolves.toEqual({ ok: true, data: { idAppointment: APPOINTMENT_ID } });
    expect(rescheduleAppointment).toHaveBeenCalledWith(APPOINTMENT_ID, { startsAt: NEW_STARTS_AT, branchId: "branch-1", veterinarianId: "vet-1" });
    expect(revalidatePath).toHaveBeenCalledWith("/app/appointments");
  });

  it("returns the error the backend reported and does not refresh", async () => {
    rescheduleAppointment.mockRejectedValue(new ApiError("validation", { status: 400 }));
    const result = await rescheduleAppointmentAction(APPOINTMENT_ID, { startsAt: NEW_STARTS_AT, branchId: "branch-1", veterinarianId: "vet-1" });
    expect(result).toMatchObject({ ok: false, kind: "validation", message: expect.any(String) });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("sends the user to sign in when the session expired", async () => {
    rescheduleAppointment.mockRejectedValue(new ApiError("unauthorized", { status: 401 }));
    await expect(rescheduleAppointmentAction(APPOINTMENT_ID, { startsAt: NEW_STARTS_AT, branchId: "branch-1", veterinarianId: "vet-1" })).rejects.toThrow("NEXT_REDIRECT");
  });
});
