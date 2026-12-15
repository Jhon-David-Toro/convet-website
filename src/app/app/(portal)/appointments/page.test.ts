import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "jwt" }) }) }));

import { loadCustomerAppointments } from "./page";

const getMyAppointmentsMock = vi.fn();
const getMyPetsMock = vi.fn();
const getBranchesMock = vi.fn();
const getBranchServicesMock = vi.fn();
const getBookableVetsMock = vi.fn();

vi.mock("@/lib/api/appointments.api", () => ({
  getMyAppointments: (...args: unknown[]) => getMyAppointmentsMock(...args),
}));
vi.mock("@/lib/api/pets.api", () => ({
  getMyPets: (...args: unknown[]) => getMyPetsMock(...args),
}));
vi.mock("@/lib/api/branches.api", () => ({
  getBranches: (...args: unknown[]) => getBranchesMock(...args),
  getBranchServices: (...args: unknown[]) => getBranchServicesMock(...args),
}));
vi.mock("@/lib/api/staff.api", () => ({
  getBookableVets: (...args: unknown[]) => getBookableVetsMock(...args),
}));

const APPOINTMENT = {
  idAppointment: "apt-1",
  customerId: "c1",
  petId: "pet-1",
  branchId: "branch-1",
  branchServiceId: "bs-1",
  veterinarianId: "vet-1",
  startsAt: "2026-10-09T09:30:00-04:00",
  endsAt: "2026-10-09T09:50:00-04:00",
  status: "PENDING",
  priceAtBooking: "45.00",
  confirmationExpiresAt: "2026-10-09T09:45:00-04:00",
  notes: null,
};

beforeEach(() => {
  process.env.BACKEND_API_URL = "https://api.test";
  vi.resetAllMocks();
  getMyAppointmentsMock.mockResolvedValue([APPOINTMENT]);
  getMyPetsMock.mockResolvedValue([{ id: "pet-1", name: "Luna" }]);
  getBranchesMock.mockResolvedValue([{ idBranch: "branch-1", name: "Main clinic" }]);
  getBranchServicesMock.mockResolvedValue([
    { idBranchService: "bs-1", service: { name: "Rabies booster" } },
  ]);
  getBookableVetsMock.mockResolvedValue([{ idStaff: "vet-1", firstName: "Shirley", lastName: "Lopez" }]);
});

afterEach(() => {
  vi.restoreAllMocks();
  delete process.env.BACKEND_API_URL;
});

describe("loadCustomerAppointments", () => {
  it("fetches the customer appointments and groups them", async () => {
    const groups = await loadCustomerAppointments();

    expect(getMyAppointmentsMock).toHaveBeenCalledTimes(1);
    expect(getMyPetsMock).toHaveBeenCalledTimes(1);
    expect(getBranchesMock).toHaveBeenCalledTimes(1);
    expect(getBranchServicesMock).toHaveBeenCalledWith("branch-1");
    expect(getBookableVetsMock).toHaveBeenCalledWith("branch-1");
    expect(groups.upcoming.map((a) => a.id)).toEqual(["apt-1"]);
    expect(groups.upcoming[0].pet).toBe("Luna");
    expect(groups.upcoming[0].service).toBe("Rabies booster");
    expect(groups.upcoming[0].vet).toBe("Dr. Shirley Lopez");
    expect(groups.upcoming[0].location).toBe("Main clinic");
    expect(groups.upcoming[0].status).toBe("upcoming");
  });

  it("returns empty groups when the backend has no appointments", async () => {
    getMyAppointmentsMock.mockResolvedValue([]);
    const groups = await loadCustomerAppointments();
    expect(groups.upcoming).toEqual([]);
    expect(groups.past).toEqual([]);
    expect(groups.cancelled).toEqual([]);
    expect(getBranchServicesMock).not.toHaveBeenCalled();
    expect(getBookableVetsMock).not.toHaveBeenCalled();
  });

  it("propagates backend errors", async () => {
    getMyAppointmentsMock.mockRejectedValue(new Error("boom"));
    await expect(loadCustomerAppointments()).rejects.toThrow("boom");
  });
});
