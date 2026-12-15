import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "jwt" }) }) }));

import {
  cancelAppointment,
  changeVeterinarian,
  completeAppointment,
  confirmAppointment,
  createAppointment,
  createAppointmentForCustomer,
  getAppointment,
  getAppointmentHistory,
  getAvailability,
  getBranchAppointments,
  getCustomerAppointments,
  getMyAppointments,
  rejectAppointment,
  rescheduleAppointment,
  startAppointment,
} from "./appointments.api";
import { APPOINTMENT_ENDPOINTS } from "./appointments.contract";

const fetchMock = vi.fn();

const APPOINTMENT = {
  idAppointment: "a1",
  customerId: "c1",
  petId: "p1",
  branchId: "b1",
  branchServiceId: "bs1",
  veterinarianId: "v1",
  startsAt: "2026-10-09T09:30:00.000Z",
  endsAt: "2026-10-09T09:50:00.000Z",
  status: "PENDING",
  priceAtBooking: "45.00",
  confirmationExpiresAt: "2026-10-09T09:45:00.000Z",
  notes: null,
};

function urlOf(call0: unknown): string {
  return new URL(call0 as string).pathname;
}

beforeEach(() => {
  process.env.BACKEND_API_URL = "https://api.test";
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  delete process.env.BACKEND_API_URL;
});

describe("getAvailability", () => {
  it("calls GET /appointments/availability with the query", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({
      branchId: "b1",
      veterinarianId: "v1",
      date: "2026-10-09",
      timeZone: "America/Aruba",
      availableSlots: [],
    })));
    const result = await getAvailability({ branchId: "b1", veterinarianId: "v1", date: "2026-10-09" });
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.pathname).toBe(APPOINTMENT_ENDPOINTS.availability);
    expect(url.searchParams.get("branchId")).toBe("b1");
    expect(url.searchParams.get("veterinarianId")).toBe("v1");
    expect(url.searchParams.get("date")).toBe("2026-10-09");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
    expect(result.branchId).toBe("b1");
  });
});

describe("createAppointment", () => {
  it("calls POST /appointments with the dto", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(APPOINTMENT)));
    await createAppointment({
      petId: "p1",
      branchId: "b1",
      branchServiceId: "bs1",
      veterinarianId: "v1",
      startsAt: "2026-10-09T09:30:00.000Z",
    });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.create);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.petId).toBe("p1");
    expect(body.notes).toBeUndefined();
  });

  it("rejects with validation error", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 400, message: ["notes must not be empty"] }), { status: 400 }));
    await expect(createAppointment({ petId: "p1", branchId: "b1", branchServiceId: "bs1", veterinarianId: "v1", startsAt: "x" })).rejects.toMatchObject({
      kind: "validation",
    });
  });
});

describe("createAppointmentForCustomer", () => {
  it("calls POST /appointments/customer/:customerId with the dto", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(APPOINTMENT)));
    await createAppointmentForCustomer("c1", {
      petId: "p1",
      branchId: "b1",
      branchServiceId: "bs1",
      veterinarianId: "v1",
      startsAt: "2026-10-09T09:30:00.000Z",
    });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.createForCustomer("c1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST" });
  });
});

describe("getMyAppointments", () => {
  it("calls GET /appointments/mine", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([APPOINTMENT])));
    await getMyAppointments();
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.mine);
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
  });
});

describe("getCustomerAppointments", () => {
  it("calls GET /appointments/customer/:id", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([APPOINTMENT])));
    await getCustomerAppointments("c1");
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.customer("c1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
  });
});

describe("getBranchAppointments", () => {
  it("calls GET /appointments/branch/:id with filters", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([APPOINTMENT])));
    await getBranchAppointments("b1", { date: "2026-10-09", status: "PENDING" });
    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.pathname).toBe(APPOINTMENT_ENDPOINTS.branch("b1"));
    expect(url.searchParams.get("date")).toBe("2026-10-09");
    expect(url.searchParams.get("status")).toBe("PENDING");
  });
});

describe("getAppointment", () => {
  it("calls GET /appointments/:id", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(APPOINTMENT)));
    await getAppointment("a1");
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.detail("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
  });
});

describe("getAppointmentHistory", () => {
  it("calls GET /appointments/:id/history", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify([{ idAppointmentHistory: "h1", appointmentId: "a1", action: "CREATED", createdAt: "2026-10-09T09:30:00.000Z" }])));
    await getAppointmentHistory("a1");
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.history("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "GET" });
  });
});

describe("confirmAppointment", () => {
  it("calls PATCH /appointments/:id/confirm with endsAt", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "CONFIRMED" })));
    await confirmAppointment("a1", { endsAt: "2026-10-09T09:50:00.000Z" });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.confirm("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.endsAt).toBe("2026-10-09T09:50:00.000Z");
  });
});

describe("rejectAppointment", () => {
  it("calls PATCH /appointments/:id/reject with reason", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "REJECTED" })));
    await rejectAppointment("a1", { reason: "No show" });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.reject("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.reason).toBe("No show");
  });
});

describe("cancelAppointment", () => {
  it("calls PATCH /appointments/:id/cancel with reason", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "CANCELLED" })));
    await cancelAppointment("a1", { reason: "Changed plans" });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.cancel("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.reason).toBe("Changed plans");
  });
});

describe("startAppointment", () => {
  it("calls PATCH /appointments/:id/start without body", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "IN_PROGRESS" })));
    await startAppointment("a1");
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.start("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    expect(fetchMock.mock.calls[0][1].body).toBeUndefined();
  });
});

describe("completeAppointment", () => {
  it("calls PATCH /appointments/:id/complete with clinical fields", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "COMPLETED" })));
    await completeAppointment("a1", { observations: "All good", diagnosis: "Healthy" });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.complete("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.observations).toBe("All good");
    expect(body.diagnosis).toBe("Healthy");
  });
});

describe("rescheduleAppointment", () => {
  it("calls PATCH /appointments/:id/reschedule with new slot", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ ...APPOINTMENT, status: "CONFIRMED" })));
    await rescheduleAppointment("a1", {
      startsAt: "2026-10-10T10:00:00.000Z",
      branchId: "b1",
      veterinarianId: "v2",
    });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.reschedule("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.startsAt).toBe("2026-10-10T10:00:00.000Z");
    expect(body.branchId).toBe("b1");
    expect(body.veterinarianId).toBe("v2");
  });
});

describe("changeVeterinarian", () => {
  it("calls PATCH /appointments/:id/veterinarian with new vet id", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(APPOINTMENT)));
    await changeVeterinarian("a1", { veterinarianId: "v2" });
    expect(urlOf(fetchMock.mock.calls[0][0])).toBe(APPOINTMENT_ENDPOINTS.veterinarian("a1"));
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "PATCH" });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.veterinarianId).toBe("v2");
  });
});

describe("error handling", () => {
  it("throws not-found when the appointment does not exist", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 404, message: "Appointment not found" }), { status: 404 }));
    await expect(getAppointment("a1")).rejects.toMatchObject({ kind: "not-found", status: 404 });
  });

  it("throws forbidden when the user lacks access", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 403, message: "Forbidden" }), { status: 403 }));
    await expect(getMyAppointments()).rejects.toMatchObject({ kind: "forbidden", status: 403 });
  });

  it("maps 500 to server error", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ statusCode: 500, message: "Internal error" }), { status: 500 }));
    await expect(getMyAppointments()).rejects.toMatchObject({ kind: "server", status: 500 });
  });
});
