import {
  createAppointment,
} from "@/lib/api/appointments.api";
import { getBranchServices } from "@/lib/api/branches.api";
import { getBookableVets } from "@/lib/api/staff.api";
import { labelToMinutes } from "@/lib/booking/booking.utils";
import type { BookingSelection, ConfirmResult } from "@/components/sections/BookingFlow/BookingFlow.types";

/**
 * Time-zone offset of Aruba (`America/Aruba`, UTC-4 all year, no daylight saving),
 * formatted as `±HH:mm` so the backend receives an ISO instant with timezone.
 */
export function arubaOffset(): string {
  const now = new Date();
  const aruba = new Date(now.toLocaleString("en-US", { timeZone: "America/Aruba" }));
  const utc = new Date(now.toLocaleString("en-US", { timeZone: "UTC" }));
  const offsetMs = aruba.getTime() - utc.getTime();
  const sign = offsetMs >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMs);
  const h = Math.floor(abs / 3_600_000).toString().padStart(2, "0");
  const m = Math.floor((abs % 3_600_000) / 60_000).toString().padStart(2, "0");
  return `${sign}${h}:${m}`;
}

/**
 * Resolves the customer-facing booking selection to the backend identifiers of the chosen
 * branch service and veterinarian.
 *
 * Notes:
 * - `branchId` is read from `GET /branches`, which is available to any signed-in user and
 *   returns only active branches for non-admins.
 * - `GET /branches/:branchId/services` is readable by CUSTOMER and STAFF (phase 03C). It
 *   already returns only reservable services (active assignment, active and published
 *   service), so `idBranchService` can be resolved here without admin endpoints.
 * - `GET /branches/:branchId/staff` is readable by CUSTOMER and STAFF (phase 03C). Its
 *   public answer already contains only active veterinarians, with public fields only
 *   (`idStaff`, `firstName`, `lastName`, `specialty`).
 *
 * @param branchId Id of the active branch.
 * @param selection Service slug and vet id chosen in the booking flow.
 * @returns The `branchServiceId` and `veterinarianId` to send to `createAppointment`.
 */
export async function resolveBooking(
  branchId: string,
  selection: Pick<BookingSelection, "serviceId" | "branchServiceId" | "vetId">,
): Promise<{ branchServiceId: string; veterinarianId: string }> {
  let branchServiceId = selection.branchServiceId;

  if (!branchServiceId) {
    const branchServices = await getBranchServices(branchId);

    const branchService = branchServices.find(
      (bs) => bs.service.slug === selection.serviceId && bs.isActive,
    );
    if (!branchService) {
      throw new Error(
        `Service "${selection.serviceId}" is not offered in this branch`,
      );
    }
    branchServiceId = branchService.idBranchService;
  }

  const vets = await getBookableVets(branchId);
  if (vets.length === 0) {
    throw new Error("No veterinarian available in this branch");
  }

  let veterinarianId: string;
  if (selection.vetId === "any") {
    veterinarianId = vets[0].idStaff;
  } else {
    const vet = vets.find(
      (v) => v.idStaff === selection.vetId || `${v.firstName} ${v.lastName}` === selection.vetId,
    );
    if (!vet) {
      throw new Error(`Veterinarian "${selection.vetId}" is not available`);
    }
    veterinarianId = vet.idStaff;
  }

  return { branchServiceId, veterinarianId };
}

/**
 * Builds the `createAppointment` payload from a booking-flow selection and the resolved
 * backend identifiers. The start instant is built from the chosen day and time in the
 * Aruba time zone (`America/Aruba`), so the backend receives an ISO instant with timezone.
 *
 * @param selection Pet, day, time and notes chosen in the flow.
 * @param branchId Id of the active branch.
 * @param branchServiceId Id of the service offered in the branch.
 * @param veterinarianId Id of the veterinarian.
 * @returns The payload accepted by `POST /appointments`.
 */
export function toAppointmentDto(
  selection: Pick<
    BookingSelection,
    "petId" | "date" | "time" | "notes"
  >,
  branchId: string,
  branchServiceId: string,
  veterinarianId: string,
) {
  const minutes = labelToMinutes(selection.time);
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  const startsAt = `${selection.date}T${hh}:${mm}:00${arubaOffset()}`;

  return {
    petId: selection.petId,
    branchId,
    branchServiceId,
    veterinarianId,
    startsAt,
    notes: selection.notes.trim() || undefined,
  };
}

/**
 * Creates the appointment in the backend from the booking-flow selection.
 * Runs server-side: the session cookie is sent to the backend, so the customer keeps
 * their session and the token never reaches the browser.
 *
 * @param branchId Id of the active branch.
 * @param selection Pet, service, vet, day, time and notes chosen in the flow.
 * @returns `{ ok: true }` when the backend created the appointment, or
 *   `{ ok: false; alternatives: [] }` when it could not be created.
 */
export async function bookAppointment(
  branchId: string,
  selection: BookingSelection,
): Promise<ConfirmResult> {
  if (selection.petId === "new") {
    return { ok: false, alternatives: [] };
  }

  let branchServiceId: string;
  let veterinarianId: string;
  try {
    const resolved = await resolveBooking(branchId, {
      serviceId: selection.serviceId,
      vetId: selection.vetId,
    });
    branchServiceId = resolved.branchServiceId;
    veterinarianId = resolved.veterinarianId;
  } catch {
    return { ok: false, alternatives: [] };
  }

  const dto = toAppointmentDto(
    selection,
    branchId,
    branchServiceId,
    veterinarianId,
  );

  try {
    await createAppointment(dto);
    return { ok: true };
  } catch {
    return { ok: false, alternatives: [] };
  }
}
