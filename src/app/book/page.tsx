import type { Metadata } from "next";

import { BookingFlow } from "@/components/sections/BookingFlow";
import { loadData } from "@/lib/api/api.guard";
import { getMyPets } from "@/lib/api/pets.api";
import { getBranches, getBranchServices } from "@/lib/api/branches.api";
import type { BranchServiceDto } from "@/lib/api/branches.contract";
import { NO_INDEX } from "@/lib/site/seo.constants";
import { addPetAction } from "@/app/app/(portal)/pets/actions";
import { bookAppointment } from "./booking.action";
import type { BookingSelection } from "@/components/sections/BookingFlow/BookingFlow.types";
import type { BookPageProps } from "./page.types";

export const metadata: Metadata = {
  robots: NO_INDEX,
  title: "Book a visit · CONVET",
  description:
    "Choose your pet, the service, the vet and a day and time. No payment is needed.",
};

/**
 * Booking page: ?service= starts the booking with that service already chosen.
 */
export default async function BookPage({ searchParams }: BookPageProps) {
  const [{ service }, petsResult, branchesResult] = await Promise.all([
    searchParams,
    loadData(getMyPets),
    loadData(getBranches),
  ]);

  if ("error" in petsResult) {
    throw petsResult.error;
  }
  if ("error" in branchesResult) {
    throw branchesResult.error;
  }

  const branches = branchesResult.data;
  const activeBranch = branches.find((branch) => branch.isActive);
  if (!activeBranch) {
    throw new Error("No active branch available for bookings");
  }
  const branchId = activeBranch.idBranch;

  const branchServicesResult = await loadData(() => getBranchServices(branchId));

  let branchServices: BranchServiceDto[] = [];
  let servicesError: string | undefined;

  if ("error" in branchServicesResult) {
    servicesError = branchServicesResult.error?.message;
  } else {
    branchServices = branchServicesResult.data;
  }

  const initialServiceId =
    service && branchServices.find((bs) => bs.service.slug === service)
      ? service
      : undefined;

  /** Server Action: a plain closure cannot be passed from a Server Component to the client flow. */
  async function confirmBooking(selection: BookingSelection) {
    "use server";
    return bookAppointment(branchId, selection);
  }

  return (
    <BookingFlow
      pets={petsResult.data}
      branchServices={branchServices}
      initialServiceId={initialServiceId}
      error={servicesError}
      onAddPet={addPetAction}
      onConfirm={confirmBooking}
    />
  );
}
