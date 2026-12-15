import { describe, expect, it } from "vitest";

import { buildLookups, groupAppointments, toCustomerAppointments, updateRescheduledAppointment } from "./appointments-to-customer.mapper";
import type { AppointmentDto } from "./appointments.contract";
import type { CustomerAppointment } from "@/lib/customer/customer.types";

const APPOINTMENT: AppointmentDto = {
  idAppointment: "apt-1",
  customerId: "c1",
  petId: "pet-1",
  branchId: "branch-1",
  branchServiceId: "bs-1",
  veterinarianId: "vet-1",
  startsAt: "2026-10-09T09:30:00-04:00",
  endsAt: "2026-10-09T09:50:00-04:00",
  status: "PENDING",
  priceAtBooking: 45,
  confirmationExpiresAt: "2026-10-09T09:45:00-04:00",
  notes: undefined,
};

const LOOKUPS = {
  pets: [{ idPet: "pet-1", name: "Luna" }],
  branches: [{ idBranch: "branch-1", name: "Main clinic" }],
  branchServices: [
    { idBranchService: "bs-1", service: { name: "Rabies booster" } },
  ],
  vets: [{ idStaff: "vet-1", firstName: "Shirley", lastName: "Lopez" }],
};

function uiAppointment(status: CustomerAppointment["status"], id: string): CustomerAppointment {
  return {
    id,
    iso: "2026-10-09T09:30:00-04:00",
    startTime: "9:30 AM",
    vetId: "vet-1",
    serviceId: "bs-1",
    status,
    month: "Oct",
    day: "09",
    weekday: "Fri",
    service: "Rabies booster",
    time: "9:30 AM · 20 min",
    pet: "Luna",
    vet: "Dr. Shirley",
    location: "Main clinic",
    branchId: "branch-1",
  };
}

describe("toCustomerAppointments", () => {
  it("maps a real backend appointment to the UI model", () => {
    const result = toCustomerAppointments([APPOINTMENT], buildLookups(LOOKUPS));

    expect(result).toHaveLength(1);
    const a = result[0];
    expect(a.id).toBe("apt-1");
    expect(a.pet).toBe("Luna");
    expect(a.service).toBe("Rabies booster");
    expect(a.vet).toBe("Dr. Shirley Lopez");
    expect(a.location).toBe("Main clinic");
    expect(a.status).toBe("upcoming");
    expect(a.month).toBe("Oct");
    expect(a.day).toBe("09");
    expect(a.weekday).toBe("Fri");
    expect(a.startTime).toBe("9:30 AM");
    expect(a.time).toBe("9:30 AM · 20 min");
    expect(a.iso).toBe("2026-10-09T09:30:00-04:00");
  });

  it("maps PENDING and CONFIRMED to upcoming", () => {
    for (const status of ["PENDING", "CONFIRMED"] as const) {
      const result = toCustomerAppointments(
        [{ ...APPOINTMENT, idAppointment: status, status }],
        buildLookups(LOOKUPS),
      );
      expect(result[0].status).toBe("upcoming");
    }
  });

  it("maps IN_PROGRESS to today", () => {
    const result = toCustomerAppointments(
      [{ ...APPOINTMENT, idAppointment: "today", status: "IN_PROGRESS" }],
        buildLookups(LOOKUPS),
    );
    expect(result[0].status).toBe("today");
  });

  it("maps COMPLETED to completed", () => {
    const result = toCustomerAppointments(
      [{ ...APPOINTMENT, idAppointment: "completed", status: "COMPLETED" }],
        buildLookups(LOOKUPS),
    );
    expect(result[0].status).toBe("completed");
  });

  it("maps CANCELLED, REJECTED and EXPIRED to cancelled", () => {
    for (const status of ["CANCELLED", "REJECTED", "EXPIRED"] as const) {
      const result = toCustomerAppointments(
        [{ ...APPOINTMENT, idAppointment: status, status }],
        buildLookups(LOOKUPS),
      );
      expect(result[0].status).toBe("cancelled");
    }
  });

  it("uses default duration when endsAt is missing", () => {
    const result = toCustomerAppointments(
      [{ ...APPOINTMENT, idAppointment: "no-end", endsAt: undefined }],
        buildLookups(LOOKUPS),
    );
    expect(result[0].time).toBe("9:30 AM · 20 min");
  });

  it("sorts newest first", () => {
    const older = { ...APPOINTMENT, idAppointment: "older", startsAt: "2026-10-01T09:30:00-04:00" };
    const result = toCustomerAppointments([APPOINTMENT, older], buildLookups(LOOKUPS));
    expect(result[0].id).toBe("apt-1");
    expect(result[1].id).toBe("older");
  });

  it("leaves unknown names empty instead of inventing them", () => {
    const result = toCustomerAppointments(
      [{ ...APPOINTMENT, idAppointment: "unknown", petId: "no-pet" }],
        buildLookups({ pets: [], branches: [], branchServices: [], vets: [] }),
    );
    expect(result[0].pet).toBe("");
    expect(result[0].service).toBe("");
    expect(result[0].vet).toBe("");
    expect(result[0].location).toBe("");
  });
});

describe("buildLookups", () => {
  it("builds lookup tables keyed by id", () => {
    const lookups = buildLookups(LOOKUPS);
    expect(lookups.pets["pet-1"]).toBe("Luna");
    expect(lookups.branches["branch-1"]).toBe("Main clinic");
    expect(lookups.services["bs-1"]).toBe("Rabies booster");
    expect(lookups.vets["vet-1"]).toBe("Dr. Shirley Lopez");
  });
});

describe("groupAppointments", () => {
  it("groups upcoming and today into upcoming, completed into past, cancelled into cancelled", () => {
    const appointments = [
      uiAppointment("upcoming", "a1"),
      uiAppointment("today", "a2"),
      uiAppointment("completed", "a3"),
      uiAppointment("cancelled", "a4"),
    ];
    const groups = groupAppointments(appointments);
    expect(groups.upcoming.map((a) => a.id)).toEqual(["a1", "a2"]);
    expect(groups.past.map((a) => a.id)).toEqual(["a3"]);
    expect(groups.cancelled.map((a) => a.id)).toEqual(["a4"]);
  });
});

describe("updateRescheduledAppointment", () => {
  const existing: CustomerAppointment = uiAppointment("upcoming", "apt-1");

  it("updates start time, date parts and duration label", () => {
    const dto = { startsAt: "2026-10-10T10:00:00-04:00", endsAt: "2026-10-10T10:30:00-04:00" };
    const result = updateRescheduledAppointment(existing, dto);

    expect(result.id).toBe("apt-1");
    expect(result.iso).toBe("2026-10-10T10:00:00-04:00");
    expect(result.startTime).toBe("10:00 AM");
    expect(result.month).toBe("Oct");
    expect(result.day).toBe("10");
    expect(result.weekday).toBe("Sat");
    expect(result.time).toBe("10:00 AM · 30 min");
    // Unchanged fields preserved
    expect(result.pet).toBe("Luna");
    expect(result.service).toBe("Rabies booster");
    expect(result.vet).toBe("Dr. Shirley");
    expect(result.location).toBe("Main clinic");
    expect(result.branchId).toBe("branch-1");
    expect(result.status).toBe("upcoming");
  });

  it("falls back to default duration when endsAt is missing", () => {
    const dto = { startsAt: "2026-10-10T10:00:00-04:00", endsAt: undefined };
    const result = updateRescheduledAppointment(existing, dto);

    expect(result.time).toBe("10:00 AM · 20 min");
  });

  it("does not mutate the original appointment", () => {
    const dto = { startsAt: "2026-10-10T10:00:00-04:00", endsAt: "2026-10-10T10:30:00-04:00" };
    updateRescheduledAppointment(existing, dto);

    expect(existing.iso).toBe("2026-10-09T09:30:00-04:00");
    expect(existing.startTime).toBe("9:30 AM");
    expect(existing.time).toBe("9:30 AM · 20 min");
  });
});
