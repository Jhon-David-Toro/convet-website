import type { Metadata } from "next";
import { Suspense } from "react";

import { CustomerAppointments } from "@/components/sections/CustomerAppointments";
import { loadData } from "@/lib/api/api.guard";
import { getMyAppointments } from "@/lib/api/appointments.api";
import { getMyPets } from "@/lib/api/pets.api";
import { getBranches } from "@/lib/api/branches.api";
import { getBranchServices } from "@/lib/api/branches.api";
import { getBookableVets } from "@/lib/api/staff.api";
import { buildLookups, groupAppointments, toCustomerAppointments } from "@/lib/api/appointments-to-customer.mapper";
import type { AppointmentGroups } from "@/components/sections/CustomerAppointments/CustomerAppointments.types";
import type { ApiError } from "@/lib/api/api.errors";

export const metadata: Metadata = {
  title: "Appointments · CONVET",
};

/**
 * Fetches the appointments of the signed-in customer and enriches them with the names
 * of pet, service, veterinarian and branch the cards need. Runs on the server, so the
 * session cookie reaches the backend and the token never leaves it.
 *
 * @returns The appointments grouped by tab, or `undefined` when the backend failed.
 * @throws Redirects to sign-in when the session is missing or expired.
 */
/**
 * Fetches the appointments of the signed-in customer and enriches them with the names
 * of pet, service, veterinarian and branch the cards need. Runs on the server, so the
 * session cookie reaches the backend and the token never leaves it.
 *
 * @returns The appointments grouped by tab, or `undefined` when the backend failed.
 * @throws Redirects to sign-in when the session is missing or expired.
 */
export async function loadCustomerAppointments(): Promise<AppointmentGroups> {
  const appointments = await getMyAppointments();
  const [pets, branches] = await Promise.all([getMyPets(), getBranches()]);
  const branchIds = [...new Set(appointments.map((appointment) => appointment.branchId))];
  const allBranchServices = (await Promise.all(branchIds.map((branchId) => getBranchServices(branchId)))).flat();
  const allVets = (await Promise.all(branchIds.map((branchId) => getBookableVets(branchId)))).flat();

  const lookups = buildLookups({
    pets: pets.map((pet) => ({ idPet: pet.id, name: pet.name })),
    branches,
    branchServices: allBranchServices,
    vets: allVets,
  });

  return groupAppointments(toCustomerAppointments(appointments, lookups));
}

/**
 * Appointments page of the customer area. Reads the query string (`?cancel=`), so it
 * renders inside `Suspense`. Shows the real appointments of the signed-in customer,
 * with loading, empty and error states handled by the client component.
 *
 * @returns The rendered element.
 */
export default async function CustomerAppointmentsPage() {
  const result = await loadData(loadCustomerAppointments);
  let groups: AppointmentGroups = { upcoming: [], past: [], cancelled: [] };
  let error: ApiError | undefined;
  if ("error" in result) {
    error = result.error;
  } else {
    groups = result.data;
  }

  return (
    <Suspense fallback={<CustomerAppointments groups={groups} loading />}>
      <CustomerAppointments groups={groups} error={error} loading={false} />
    </Suspense>
  );
}
