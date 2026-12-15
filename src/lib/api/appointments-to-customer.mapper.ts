import type { AppointmentDto } from "./appointments.contract";
import type { CustomerAppointment } from "@/lib/customer/customer.types";

type Lookups = {
  pets: Record<string, string>;
  branches: Record<string, string>;
  services: Record<string, string>;
  vets: Record<string, string>;
};

const DEFAULT_DURATION_MINUTES = 20;

/** Backend statuses that belong to the "today" customer tab. */
function isToday(status: AppointmentDto["status"]): boolean {
  return status === "IN_PROGRESS";
}

/** Backend statuses that belong to the "cancelled" customer tab. */
function isCancelled(status: AppointmentDto["status"]): boolean {
  return status === "CANCELLED" || status === "REJECTED" || status === "EXPIRED";
}

/** Converts a backend appointment status into a customer-facing card status. */
function mapCardStatus(status: AppointmentDto["status"]): CustomerAppointment["status"] {
  if (status === "COMPLETED") return "completed";
  if (isToday(status)) return "today";
  if (isCancelled(status)) return "cancelled";
  return "upcoming";
}

/** Converts a customer-facing card status into the tab it belongs to. */
function mapTab(status: CustomerAppointment["status"]): "upcoming" | "past" | "cancelled" {
  if (status === "completed") return "past";
  if (status === "cancelled") return "cancelled";
  return "upcoming";
}

/** Formats an ISO instant in the Aruba time zone into month, day and weekday parts. */
function formatArubaDate(iso: string): { month: string; day: string; weekday: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Aruba",
    month: "short",
    day: "2-digit",
    weekday: "short",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return { month: get("month"), day: get("day"), weekday: get("weekday") };
}

/** Formats an ISO instant into a clock time in the Aruba time zone, e.g. "9:30 AM". */
function formatArubaTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Aruba",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

/** Duration of an appointment in minutes, falling back to the default when the end is missing. */
function appointmentDuration(startsAt: string, endsAt: AppointmentDto["endsAt"]): number {
  if (!endsAt) return DEFAULT_DURATION_MINUTES;
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  if (!start || !end || end <= start) return DEFAULT_DURATION_MINUTES;
  return Math.round((end - start) / 60_000);
}

/**
 * Turns backend appointments into the customer-facing appointments the portal shows.
 * Names (pet, service, vet, location) are resolved from the lookups the page fetched;
 * the mapper itself only maps, formats and groups.
 *
 * @param appointments Appointments as `GET /appointments/mine` sends them.
 * @param lookups Lookup tables: pets, branches, branch services and bookable vets.
 * @returns Appointments ready for the cards and tabs, newest first.
 */
export function toCustomerAppointments(
  appointments: AppointmentDto[],
  lookups: Lookups,
): CustomerAppointment[] {
  return appointments
    .map((appointment) => {
      const { month, day, weekday } = formatArubaDate(appointment.startsAt);
      const startTime = formatArubaTime(appointment.startsAt);
      const duration = appointmentDuration(appointment.startsAt, appointment.endsAt);
      const time = `${startTime} · ${duration} min`;

      return {
        id: appointment.idAppointment,
        iso: appointment.startsAt,
        startTime,
        vetId: appointment.veterinarianId,
        serviceId: appointment.branchServiceId,
        branchId: appointment.branchId,
        status: mapCardStatus(appointment.status),
        month,
        day,
        weekday,
        service: lookups.services[appointment.branchServiceId] ?? "",
        time,
        pet: lookups.pets[appointment.petId] ?? "",
        vet: lookups.vets[appointment.veterinarianId] ?? "",
        location: lookups.branches[appointment.branchId] ?? "",
      };
    })
    .sort((a, b) => (b.iso.localeCompare(a.iso)));
}

/**
 * Builds the lookup tables the mapper needs from the lists the page fetched.
 *
 * @param pets Pets of the customer (`GET /pets`).
 * @param branches Branches (`GET /branches`).
 * @param branchServices Services offered in a branch (`GET /branches/:id/services`).
 * @param vets Bookable vets of a branch (`GET /branches/:id/staff`).
 * @returns Lookup tables keyed by id.
 */
export function buildLookups({
  pets,
  branches,
  branchServices,
  vets,
}: {
  pets: { idPet: string; name: string }[];
  branches: { idBranch: string; name: string }[];
  branchServices: { idBranchService: string; service: { name: string } }[];
  vets: { idStaff: string; firstName: string; lastName: string }[];
}): Lookups {
  return {
    pets: Object.fromEntries(pets.map((pet) => [pet.idPet, pet.name])),
    branches: Object.fromEntries(branches.map((branch) => [branch.idBranch, branch.name])),
    services: Object.fromEntries(
      branchServices.map((bs) => [bs.idBranchService, bs.service.name]),
    ),
    vets: Object.fromEntries(
      vets.map((vet) => [vet.idStaff, `Dr. ${vet.firstName} ${vet.lastName}`]),
    ),
  };
}

/**
 * Groups customer appointments by the tab they belong to.
 *
 * @param appointments Appointments already mapped for the UI.
 * @returns Appointments grouped by `upcoming`, `past` and `cancelled`.
 */
export function groupAppointments(
  appointments: CustomerAppointment[],
): Record<"upcoming" | "past" | "cancelled", CustomerAppointment[]> {
  const groups: Record<"upcoming" | "past" | "cancelled", CustomerAppointment[]> = {
    upcoming: [],
    past: [],
    cancelled: [],
  };
  for (const appointment of appointments) {
    groups[mapTab(appointment.status)].push(appointment);
  }
  return groups;
}

/**
 * Updates an existing customer appointment with the new start (and optional end)
 * returned by the backend after a successful reschedule. All other fields (pet,
 * service, vet, location, status) are preserved because the reschedule endpoint
 * only changes the time slot.
 *
 * @param existing The appointment as it currently appears in the UI.
 * @param dto The backend response with the new `startsAt` and optional `endsAt`.
 * @returns The updated appointment, ready to replace the old one in its group.
 */
export function updateRescheduledAppointment(
  existing: CustomerAppointment,
  dto: Pick<AppointmentDto, "startsAt" | "endsAt">,
): CustomerAppointment {
  const { month, day, weekday } = formatArubaDate(dto.startsAt);
  const startTime = formatArubaTime(dto.startsAt);
  const duration = appointmentDuration(dto.startsAt, dto.endsAt);
  const time = `${startTime} · ${duration} min`;

  return {
    ...existing,
    iso: dto.startsAt,
    startTime,
    month,
    day,
    weekday,
    time,
  };
}
