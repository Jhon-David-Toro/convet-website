import type { MonthDayState } from "@/components/patterns/MonthCalendar";
import type { BookingSummaryProps } from "@/components/patterns/BookingSummary";
import { Cat, Dog, Stethoscope, Users, User } from "@/components/ui/Icon";
import type { BranchServiceDto } from "@/lib/api/branches.contract";
import { whatsappLink } from "@/lib/site/whatsapp";
import type { PetItem } from "@/lib/customer/customer.types";
import {
  ANY_VET_ID,
  BOOKING_LOCATION,
  BOOKING_MONTH,
  BOOKING_PET_LINES,
  BOOKING_TODAY,
  BOOKING_VETS,
  DAY_FORMAT,
  DAYS_IN_MONTH,
  DEFAULT_SERVICE_DURATION,
  FEW_LEFT_DAYS,
  FULL_DAYS,
  FULL_FORMAT,
  MINUTES_PER_HOUR,
  MS_PER_DAY,
  MS_PER_MINUTE,
  NEW_PET_ID,
  NEW_PET_OPTION,
  NOON,
  SHORT_FORMAT,
  SLOT_CAPACITY,
  SLOT_LEFT_PATTERN,
  SLOT_MINUTES,
  SERVICE_DURATIONS,
  SERVICE_ICONS,
} from "./booking.constants";
import type { BookingSelection, BookingStepId, OptionItem } from "@/components/sections/BookingFlow/BookingFlow.types";
import { MOBILE_TITLES, SIDE_STEPS } from "@/components/sections/BookingFlow/BookingFlow.constants";
import type { BookingSlot, BookingVet, DayAvailability, NextAvailable, SlotState } from "./booking.types";

export function findVet(id: string): BookingVet {
  return BOOKING_VETS.find((vet) => vet.id === id) ?? BOOKING_VETS[0];
}

/**
 * Busca un servicio por slug entre los servicios ofrecidos por la sucursal.
 *
 * @param slug Slug del servicio.
 * @param branchServices Servicios ofrecidos por la sucursal.
 * @returns El servicio, o `undefined` cuando no existe.
 */
export function findBookingService(
  slug: string,
  branchServices: BranchServiceDto[],
): BranchServiceDto | undefined {
  return branchServices.find((bs) => bs.service.slug === slug);
}

/**
 * Opciones del paso de servicio, construidas desde los servicios de la sucursal.
 *
 * @param branchServices Servicios ofrecidos por la sucursal.
 * @returns Las opciones, en orden de visualización.
 */
export function serviceOptions(branchServices: BranchServiceDto[]): OptionItem[] {
  return branchServices.map((bs) => ({
    id: bs.service.slug,
    icon: SERVICE_ICONS[bs.service.slug] ?? Stethoscope,
    title: bs.service.name,
    subtitle: bs.service.shortDescription ?? bs.service.description ?? "",
    meta: `${SERVICE_DURATIONS[bs.service.slug] ?? DEFAULT_SERVICE_DURATION} min`,
    disabled: false,
  }));
}

/**
 * Opciones del paso de veterinario.
 *
 * @returns Las opciones, en orden de visualización.
 */
export function vetOptions(): OptionItem[] {
  return BOOKING_VETS.map(
    ({ id, name, schedule, nextLabel, unavailable }) => ({
      id,
      icon: id === "any" ? Users : User,
      title: name,
      subtitle: schedule,
      meta: nextLabel,
      disabled: unavailable,
    }),
  );
}

/**
 * Formatea minutos desde medianoche como hora de reloj, p. ej. 570 → "9:30 AM".
 *
 * @param minutes Minutos desde medianoche.
 * @returns La hora con AM o PM.
 */
export function minutesToLabel(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const hour12 = hours % NOON === 0 ? NOON : hours % NOON;
  return `${hour12}:${String(minutes % MINUTES_PER_HOUR).padStart(2, "0")} ${hours >= NOON ? "PM" : "AM"}`;
}

/**
 * Convierte una hora de reloj como "9:30 AM" a minutos desde medianoche.
 *
 * @param label Hora con AM o PM.
 * @returns Minutos desde medianoche.
 */
export function labelToMinutes(label: string): number {
  const [clock, meridiem] = label.split(" ");
  const [hour, minute] = clock.split(":").map(Number);
  return ((hour % NOON) + (meridiem === "PM" ? NOON : 0)) * MINUTES_PER_HOUR + minute;
}

/**
 * Rango de tiempo de una visita, p. ej. "9:30 – 9:50 AM" (ambos meridianos se escriben cuando difieren).
 *
 * @param time Hora de inicio, p. ej. "9:30 AM".
 * @param duration Duración de la visita en minutos.
 * @returns El rango de tiempo.
 */
export function timeRange(time: string, duration: number): string {
  const end = minutesToLabel(labelToMinutes(time) + duration);
  const sameMeridiem = time.slice(-2) === end.slice(-2);
  return sameMeridiem ? `${time.slice(0, -3)} – ${end}` : `${time} – ${end}`;
}

/**
 * Día de una fecha ISO escrito completo, p. ej. "Friday, October 9".
 *
 * @param iso Fecha como `YYYY-MM-DD`.
 * @returns El día completo.
 */
export function longDay(iso: string): string {
  return DAY_FORMAT.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * Día de una fecha ISO en forma corta, p. ej. "Fri, Oct 9".
 *
 * @param iso Fecha como `YYYY-MM-DD`.
 * @returns El día corto.
 */
export function shortDay(iso: string): string {
  return SHORT_FORMAT.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * Día de una fecha ISO con su año, p. ej. "Fri, Oct 9, 2026".
 *
 * @param iso Fecha como `YYYY-MM-DD`.
 * @returns El día con su año.
 */
export function fullDay(iso: string): string {
  return FULL_FORMAT.format(new Date(`${iso}T00:00:00Z`));
}

/**
 * Indica si un veterinario puede atender en un día.
 *
 * @param vet Veterinario a comprobar.
 * @param iso Fecha como `YYYY-MM-DD`.
 * @returns `off` para días que el veterinario no trabaja (o que ya pasaron; las reservas empiezan al día siguiente), `full` cuando todas las horas están ocupadas, `open` en otro caso.
 */
export function dayAvailability(vet: BookingVet, iso: string): DayAvailability {
  const weekday = new Date(`${iso}T00:00:00Z`).getUTCDay();
  if (vet.unavailable || iso <= BOOKING_TODAY || !vet.weekdays.includes(weekday)) return "off";
  return FULL_DAYS.includes(iso) ? "full" : "open";
}

/**
 * Estado de una franja según las plazas restantes: 0 es completa y un número negativo es bloqueada por la clínica.
 *
 * @param left Plazas restantes, o un número negativo para una franja bloqueada.
 * @returns El estado de la franja.
 */
function slotState(left: number): SlotState {
  if (left < 0) return "blocked";
  return left === 0 ? "full" : "open";
}

/**
 * Fecha ISO de un día del mes de reservas.
 *
 * @param day Día del mes, desde 1.
 * @returns La fecha como `YYYY-MM-DD`.
 */
function monthDay(day: number): string {
  return `${BOOKING_MONTH}-${String(day).padStart(2, "0")}`;
}

/**
 * Franjas de un veterinario en un día, cada diez minutos, cada una con cuántas plazas quedan.
 *
 * @param vet Veterinario cuya agenda se muestra.
 * @param iso Fecha como `YYYY-MM-DD`.
 * @returns Las franjas; vacía cuando el veterinario no trabaja ese día o el día está completo.
 */
export function slotsFor(vet: BookingVet, iso: string): BookingSlot[] {
  if (dayAvailability(vet, iso) !== "open") return [];
  const count = (vet.endMinutes - vet.startMinutes) / SLOT_MINUTES;

  return Array.from({ length: count }, (_, index) => {
    const left = SLOT_LEFT_PATTERN[index % SLOT_LEFT_PATTERN.length];
    return { time: minutesToLabel(vet.startMinutes + index * SLOT_MINUTES), left: Math.max(left, 0), state: slotState(left) };
  });
}

/**
 * Etiqueta bajo una franja: plazas restantes, "FULL · 5/5" o "Blocked".
 *
 * @param slot Franja a describir.
 * @returns La etiqueta de capacidad.
 */
export function capacityLabel(slot: BookingSlot): string {
  if (slot.state === "blocked") return "Blocked";
  return slot.state === "full" ? `FULL · ${SLOT_CAPACITY}/${SLOT_CAPACITY}` : `${slot.left} of ${SLOT_CAPACITY} left`;
}

/**
 * Estados de los días del calendario de reservas: los días que el veterinario no trabaja están rayados, los días con pocas plazas tienen un punto.
 *
 * @param vet Veterinario cuya agenda se muestra.
 * @returns El estado de cada día que no es simplemente disponible.
 */
export function calendarStates(vet: BookingVet): Record<string, MonthDayState> {
  const states: Record<string, MonthDayState> = {};
  for (let day = 1; day <= DAYS_IN_MONTH; day += 1) {
    const iso = monthDay(day);
    if (iso !== BOOKING_TODAY && dayAvailability(vet, iso) === "off") states[iso] = "unavailable";
    else if (FEW_LEFT_DAYS.includes(iso)) states[iso] = "few-left";
  }
  return states;
}

/**
 * Primer día y hora con plaza libre para un veterinario.
 *
 * @param vet Veterinario a buscar.
 * @returns El día y la hora, o `undefined` cuando no los hay este mes.
 */
export function nextAvailable(vet: BookingVet): NextAvailable | undefined {
  for (let day = 1; day <= DAYS_IN_MONTH; day += 1) {
    const iso = monthDay(day);
    const slot = slotsFor(vet, iso).find((candidate) => candidate.state === "open");
    if (slot) return { iso, time: slot.time };
  }
  return undefined;
}

/**
 * Primer día después de otro en el que un veterinario tiene plazas libres.
 *
 * @param vet Veterinario a buscar.
 * @param iso Día a partir del cual buscar.
 * @returns El siguiente día abierto, o `undefined` cuando no lo hay este mes.
 */
export function nextOpenDay(vet: BookingVet, iso: string): string | undefined {
  for (let day = Number(iso.slice(-2)) + 1; day <= DAYS_IN_MONTH; day += 1) {
    const candidate = monthDay(day);
    if (dayAvailability(vet, candidate) === "open") return candidate;
  }
  return undefined;
}

/**
 * Veterinario mostrado para una reserva: el elegido, o el primero que trabaje cuando se eligió "any available vet".
 *
 * @param vetId Identificador del veterinario elegido.
 * @returns El veterinario de quien se toman la agenda y las franjas.
 */
export function agendaVet(vetId: string): BookingVet {
  return vetId === ANY_VET_ID ? findVet("shirley") : findVet(vetId);
}

/**
 * Horario de trabajo de un veterinario como texto, p. ej. "9:00 AM – 12:00 PM".
 *
 * @param vet Veterinario a describir.
 * @returns La primera y última hora de su agenda.
 */
export function hoursLabel(vet: BookingVet): string {
  return `${minutesToLabel(vet.startMinutes)} – ${minutesToLabel(vet.endMinutes)}`;
}

/**
 * Explicación mostrada cuando un día está lleno para un veterinario.
 *
 * @param vet Veterinario cuyo día está lleno.
 * @param next Próximo día con plazas libres, cuando lo hay.
 * @returns La explicación, mencionando el próximo día abierto cuando lo haya.
 */
export function fullDayMessage(vet: BookingVet, next?: string): string {
  const base = `Every ${SLOT_MINUTES}-min time from ${hoursLabel(vet)} already has ${SLOT_CAPACITY} requests.`;
  return next ? `${base} Their next free day is ${shortDay(next)} — or book any available vet.` : base;
}

/**
 * Resumen de la reserva: qué se eligió hasta ahora.
 *
 * @param selection Qué se eligió hasta ahora.
 * @param pets Mascotas registradas del cliente.
 * @returns Las props del resumen de reserva.
 */
export function bookingSummary(
  selection: BookingSelection,
  pets: PetItem[],
): Pick<
  BookingSummaryProps,
  "eyebrow" | "date" | "time" | "service" | "pet" | "vet" | "location"
> {
  const serviceName = selection.serviceName;
  const duration = SERVICE_DURATIONS[selection.serviceId] ?? DEFAULT_SERVICE_DURATION;
  const pet = pets.find((item) => item.id === selection.petId);
  const vet = selection.vetId ? agendaVet(selection.vetId) : undefined;

  return {
    eyebrow: "Your visit",
    date: selection.date ? fullDay(selection.date) : "Pick a date",
    time:
      selection.time && serviceName
        ? timeRange(selection.time, duration)
        : "",
    service: serviceName
      ? {
          title: serviceName,
          detail: `${duration} min · ${duration / SLOT_MINUTES} slots of ${SLOT_MINUTES} min`,
        }
      : {
          title: "Service",
          detail: "Not selected yet",
        },
    pet: pet
      ? {
          title: pet.name,
          detail: pet.summary,
        }
      : {
          title: "Pet",
          detail: selection.petId === NEW_PET_ID ? "New pet" : "Not selected yet",
        },
    vet: vet
      ? {
          title: vet.name,
          detail: `${vet.role}${vet.license ? ` · ${vet.license}` : ""}`,
        }
      : {
          title: "Vet",
          detail: "Not selected yet",
        },
    location: BOOKING_LOCATION,
  };
}

/**
 * Línea de la barra fija en la parte inferior en pantallas pequeñas.
 *
 * @param selection Qué se eligió hasta ahora.
 * @param pets Mascotas registradas del cliente.
 * @returns El servicio, la mascota y el veterinario unidos con puntos.
 */
export function barSummaryLine(
  selection: BookingSelection,
  pets: PetItem[],
): string {
  const serviceName = selection.serviceName;
  const vet = selection.vetId ? agendaVet(selection.vetId) : undefined;

  return [
    serviceName,
    petName(selection.petId, pets),
    vet?.name,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Día y hora de la visita en una línea.
 *
 * @param selection Qué se eligió hasta ahora.
 * @returns El día y la hora, o una cadena vacía mientras falta uno.
 */
export function whenLine(selection: BookingSelection): string {
  return selection.date && selection.time
    ? `${shortDay(selection.date)} · ${selection.time}`
    : "";
}

/**
 * Día y hora hasta los cuales se puede mover la visita gratis.
 *
 * @param date Día de la visita como YYYY-MM-DD.
 * @param time Hora de inicio, p. ej. 9:30 AM.
 * @returns La fecha límite.
 */
export function freeChangeDeadline(
  date: string,
  time: string,
): string {
  const start =
    Date.parse(`${date}T00:00:00Z`) +
    labelToMinutes(time) * MS_PER_MINUTE;

  const deadline = new Date(start - MS_PER_DAY);

  return `${shortDay(deadline.toISOString().slice(0, 10))} at ${minutesToLabel(
    deadline.getUTCHours() * MINUTES_PER_HOUR +
      deadline.getUTCMinutes(),
  )}`;
}

/**
 * Frase de agradecimiento en la página de confirmación.
 *
 * @param date Día de la visita como YYYY-MM-DD.
 * @returns El título de confirmación.
 */
export function confirmedTitle(date: string): string {
  return `Request confirmed! See you ${longDay(date).split(",")[0]}.`;
}

/**
 * Opciones del paso de mascota: cada mascota registrada y una forma de agregar una nueva.
 *
 * @param pets Mascotas registradas del cliente.
 * @returns Las opciones, en orden de visualización.
 */
export function petOptions(pets: PetItem[]): OptionItem[] {
  const registeredPets = pets.map((pet) => ({
    id: pet.id,
    icon: pet.subject === "dog" ? Dog : Cat,
    title: pet.name,
    subtitle:
      BOOKING_PET_LINES[pet.id] ?? pet.profileLine,
  }));

  return [
    ...registeredPets,
    {
      id: NEW_PET_ID,
      ...NEW_PET_OPTION,
    },
  ];
}

/**
 * Name of the chosen pet.
 *
 * @param petId Id of the chosen pet.
 * @param pets Customer's registered pets.
 * @returns The pet name.
 */
export function petName(
  petId: string,
  pets: PetItem[],
): string {
  return (
    pets.find((pet) => pet.id === petId)?.name ??
    (petId === NEW_PET_ID ? "your pet" : "Pet")
  );
}

/**
 * Props de la tarjeta de cita mostrada en la página de confirmación.
 *
 * @param selection Qué se reservó.
 * @param pets Mascotas registradas del cliente.
 * @returns El bloque de fecha, servicio, hora, mascota, veterinario y ubicación.
 */
export function confirmedAppointment(
  selection: BookingSelection,
  pets: PetItem[],
) {
  const serviceName = selection.serviceName;
  const duration = SERVICE_DURATIONS[selection.serviceId] ?? DEFAULT_SERVICE_DURATION;
  const [weekday, month, day] = shortDay(selection.date)
    .replace(",", "")
    .split(" ");

  return {
    month,
    day: day.padStart(2, "0"),
    weekday,
    service: serviceName ?? "",
    time: `${selection.time} · ${duration} min`,
    pet: petName(selection.petId, pets),
    vet: agendaVet(selection.vetId).name,
    location: "Main clinic",
  };
}

/**
 * Enlace de un archivo de calendario (.ics) con la visita.
 *
 * @param selection Qué se reservó.
 * @param pets Mascotas registradas del cliente.
 * @returns Un enlace de datos que descarga el archivo de calendario.
 */
export function calendarFileHref(
  selection: BookingSelection,
  pets: PetItem[],
): string {
  const serviceName = selection.serviceName;
  const duration = SERVICE_DURATIONS[selection.serviceId] ?? DEFAULT_SERVICE_DURATION;

  const start =
    selection.date.replaceAll("-", "") +
    "T" +
    minutesToStamp(labelToMinutes(selection.time));

  const end =
    selection.date.replaceAll("-", "") +
    "T" +
    minutesToStamp(
      labelToMinutes(selection.time) + duration,
    );

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "BEGIN:VEVENT",
    `SUMMARY:${serviceName} · ${petName(selection.petId, pets)} at CONVET`,
    `DTSTART;TZID=America/Aruba:${start}`,
    `DTEND;TZID=America/Aruba:${end}`,
    "LOCATION:CONVET Aruba",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return `data:text/calendar;charset=utf-8,${encodeURIComponent(
    lines.join("\r\n"),
  )}`;
}

/**
 * Minutos desde medianoche como la parte de hora de una marca de calendario.
 *
 * @param minutes Minutos desde medianoche.
 * @returns Horas, minutos y segundos con dos dígitos cada uno.
 */
function minutesToStamp(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);

  return `${String(hours).padStart(2, "0")}${String(
    minutes % MINUTES_PER_HOUR,
  ).padStart(2, "0")}00`;
}

/**
 * Enlace que abre el chat de la clínica con la reserva ya escrita.
 *
 * @param selection Qué se reservó.
 * @param pets Mascotas registradas del cliente.
 * @returns El enlace de WhatsApp.
 */
export function confirmationChatHref(
  selection: BookingSelection,
  pets: PetItem[],
): string {
  const serviceName = selection.serviceName;

  return whatsappLink(
    `Hi! I booked ${serviceName} for ${petName(selection.petId, pets)} on ${whenLine(selection)}.`,
  );
}

/**
 * What the booking frame shows for a step.
 *
 * @param step Step the customer is on.
 * @param back Goes back one step.
 * @returns The mobile title, back function and visibility flags.
 */
export function frameChrome(
  step: BookingStepId,
  back: () => void,
) {
  const confirmed = step === "confirmed";

  return {
    mobileTitle: confirmed
      ? MOBILE_TITLES.confirmed
      : MOBILE_TITLES.booking,
    onBack:
      step === "pet" || confirmed
        ? undefined
        : back,
    showSide: SIDE_STEPS.includes(step),
    showActions: !confirmed,
  };
}