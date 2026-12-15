import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BookingSelection } from "@/components/sections/BookingFlow/BookingFlow.types";
import type { BranchServiceDto } from "@/lib/api/branches.contract";
import {
  bookAppointment,
  toAppointmentDto,
} from "./booking.action";

const createAppointmentMock = vi.fn();
const getBranchServicesMock = vi.fn();
const getBookableVetsMock = vi.fn();

vi.mock("@/lib/api/appointments.api", () => ({
  createAppointment: (...args: unknown[]) => createAppointmentMock(...args),
}));
vi.mock("@/lib/api/branches.api", () => ({
  getBranchServices: (...args: unknown[]) =>
    getBranchServicesMock(...args),
}));
vi.mock("@/lib/api/staff.api", () => ({
  getBookableVets: (...args: unknown[]) => getBookableVetsMock(...args),
}));

const SELECTION: BookingSelection = {
  petId: "pet-1",
  serviceId: "consultations",
  vetId: "vet-1",
  date: "2026-10-09",
  time: "9:30 AM",
  notes: "Rabies booster",
  whatsapp: true,
};

const SELECTION_WITH_BRANCH_SERVICE: BookingSelection = {
  ...SELECTION,
  branchServiceId: "bs-1",
  serviceName: "Consultation",
};

const BRANCH_SERVICE: BranchServiceDto = {
  idBranchService: "bs-1",
  branchId: "branch-1",
  serviceId: "service-1",
  isActive: true,
  service: {
    idService: "service-1",
    name: "Consultation",
    slug: "consultations",
    description: "General consultation",
    shortDescription: "Check-up",
    isPublished: true,
    isActive: true,
    categoryId: "cat-1",
    category: {
      idCategory: "cat-1",
      name: "General",
      slug: "general",
      description: "General care",
      isActive: true,
    },
  },
  prices: [],
};

const VET = {
  idStaff: "vet-1",
  firstName: "Dr. Shirley",
  lastName: "Lopez",
  specialty: undefined,
};

beforeEach(() => {
  vi.resetAllMocks();
  createAppointmentMock.mockResolvedValue(undefined);
  getBranchServicesMock.mockResolvedValue([BRANCH_SERVICE]);
  getBookableVetsMock.mockResolvedValue([VET]);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("toAppointmentDto", () => {
  it("builds the createAppointment payload with an Aruba-tz instant", () => {
    const dto = toAppointmentDto(
      SELECTION,
      "branch-1",
      "bs-1",
      "vet-1",
    );

    expect(dto.petId).toBe("pet-1");
    expect(dto.branchId).toBe("branch-1");
    expect(dto.branchServiceId).toBe("bs-1");
    expect(dto.veterinarianId).toBe("vet-1");
    expect(dto.startsAt).toMatch(/^2026-10-09T09:30:00[+-]\d{2}:\d{2}$/);
    expect(dto.notes).toBe("Rabies booster");
  });

  it("leaves notes undefined when empty", () => {
    const dto = toAppointmentDto(
      { ...SELECTION, notes: "   " },
      "branch-1",
      "bs-1",
      "vet-1",
    );
    expect(dto.notes).toBeUndefined();
  });
});

describe("bookAppointment", () => {
  it("creates the appointment and returns ok with real resolved ids", async () => {
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: true });
    expect(createAppointmentMock).toHaveBeenCalledTimes(1);
    const dto = createAppointmentMock.mock.calls[0][0];
    expect(dto.petId).toBe("pet-1");
    expect(dto.branchId).toBe("branch-1");
    expect(dto.branchServiceId).toBe("bs-1");
    expect(dto.veterinarianId).toBe("vet-1");
    expect(dto.startsAt).toMatch(/^2026-10-09T09:30:00[+-]\d{2}:\d{2}$/);
    expect(dto.notes).toBe("Rabies booster");
  });

  it("uses branchServiceId from selection when provided", async () => {
    const result = await bookAppointment("branch-1", SELECTION_WITH_BRANCH_SERVICE);

    expect(result).toEqual({ ok: true });
    expect(createAppointmentMock).toHaveBeenCalledTimes(1);
    const dto = createAppointmentMock.mock.calls[0][0];
    expect(dto.branchServiceId).toBe("bs-1");
    expect(dto.branchId).toBe("branch-1");
  });

  it("queries the branch services endpoint for the branch id", async () => {
    await bookAppointment("branch-1", SELECTION);
    expect(getBranchServicesMock).toHaveBeenCalledWith("branch-1");
  });

  it("queries the bookable vets endpoint for the branch id", async () => {
    await bookAppointment("branch-1", SELECTION);
    expect(getBookableVetsMock).toHaveBeenCalledWith("branch-1");
  });

  it("does not create when the pet is the 'new pet' placeholder", async () => {
    const result = await bookAppointment("branch-1", {
      ...SELECTION,
      petId: "new",
    });

    expect(result).toEqual({ ok: false, alternatives: [] });
    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(getBranchServicesMock).not.toHaveBeenCalled();
    expect(getBookableVetsMock).not.toHaveBeenCalled();
  });

  it("returns failure when the service is not offered in the branch", async () => {
    getBranchServicesMock.mockResolvedValue([]);
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: false, alternatives: [] });
    expect(createAppointmentMock).not.toHaveBeenCalled();
    expect(getBookableVetsMock).not.toHaveBeenCalled();
  });

  it("returns failure when there are no veterinarians available", async () => {
    getBookableVetsMock.mockResolvedValue([]);
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: false, alternatives: [] });
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it("returns failure when createAppointment fails", async () => {
    createAppointmentMock.mockRejectedValue(new Error("boom"));
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: false, alternatives: [] });
  });

  it("uses 'any' vet → first branch vet id", async () => {
    const result = await bookAppointment("branch-1", {
      ...SELECTION,
      vetId: "any",
    });

    expect(result).toEqual({ ok: true });
    const dto = createAppointmentMock.mock.calls[0][0];
    expect(dto.veterinarianId).toBe("vet-1");
  });

  it("resolves the veterinarian by idStaff", async () => {
    const result = await bookAppointment("branch-1", {
      ...SELECTION,
      vetId: "vet-1",
    });

    expect(result).toEqual({ ok: true });
    const dto = createAppointmentMock.mock.calls[0][0];
    expect(dto.veterinarianId).toBe("vet-1");
  });

  it("resolves the veterinarian by full name", async () => {
    const result = await bookAppointment("branch-1", {
      ...SELECTION,
      vetId: "Dr. Shirley Lopez",
    });

    expect(result).toEqual({ ok: true });
    const dto = createAppointmentMock.mock.calls[0][0];
    expect(dto.veterinarianId).toBe("vet-1");
  });

  it("does not call createAppointment when service resolution fails", async () => {
    getBranchServicesMock.mockRejectedValue(new Error("down"));
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: false, alternatives: [] });
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });

  it("does not call createAppointment when vet resolution fails", async () => {
    getBookableVetsMock.mockRejectedValue(new Error("down"));
    const result = await bookAppointment("branch-1", SELECTION);

    expect(result).toEqual({ ok: false, alternatives: [] });
    expect(createAppointmentMock).not.toHaveBeenCalled();
  });
});
