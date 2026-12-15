import { beforeEach, describe, expect, it, vi } from "vitest";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("./api.client", () => ({ apiRequest: request }));

import { getMyBranches } from "./staff.api";
import { staffMyBranchSchema } from "./staff.contract";

beforeEach(() => request.mockReset());

describe("getMyBranches", () => {
  it("returns the branches of the signed-in staff user", async () => {
    const branches = [
      { branchId: "b1", name: "Oranjestad", timeZone: "America/Aruba", isActive: true },
    ];
    request.mockResolvedValue(branches);

    const result = await getMyBranches();

    expect(result).toEqual(branches);
    expect(request).toHaveBeenCalledWith("/staff/me/branches", expect.objectContaining({ schema: expect.anything() }));
    expect(result.every((branch) => staffMyBranchSchema.safeParse(branch).success)).toBe(true);
  });

  it("returns multiple branches when the staff user is assigned to several", async () => {
    const branches = [
      { branchId: "b1", name: "Oranjestad", timeZone: "America/Aruba", isActive: true },
      { branchId: "b2", name: "San Nicolas", timeZone: "America/Aruba", isActive: true },
    ];
    request.mockResolvedValue(branches);

    const result = await getMyBranches();

    expect(result).toEqual(branches);
    expect(result).toHaveLength(2);
  });

  it("returns an empty list when the staff user has no active branches", async () => {
    request.mockResolvedValue([]);

    const result = await getMyBranches();

    expect(result).toEqual([]);
  });
});
