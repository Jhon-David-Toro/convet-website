import { useState } from "react";

import { ANY_VET_ID } from "@/lib/booking/booking.constants";
import { useLoadingDelay } from "@/lib/shared/useLoadingDelay";

import { EMPTY_SELECTION, LOADING_MS } from "../BookingFlow.constants";
import type {
  BookingSelection,
  BookingSelectionState,
  UseBookingSelectionParams,
} from "../BookingFlow.types";

/**
 * Gestiona la selección de reserva del cliente y limpia los campos dependientes
 * cuando cambia el veterinario o la fecha.
 *
 * @param params Identificadores iniciales de mascota y servicio, y servicios de la sucursal.
 * @returns La selección, el estado de carga y los helpers de selección.
 */
export function useBookingSelection({
  initialPetId,
  initialServiceId,
  branchServices,
}: UseBookingSelectionParams): BookingSelectionState {
  const validService = branchServices.find(
    (bs) => bs.service.slug === initialServiceId,
  );
  const initialServiceSlug = validService ? validService.service.slug : "";
  const initialBranchServiceId = validService
    ? validService.idBranchService
    : undefined;
  const initialServiceName = validService ? validService.service.name : "";

  const initialSelection: BookingSelection = {
    ...EMPTY_SELECTION,
    petId: initialPetId,
    serviceId: initialServiceSlug,
    branchServiceId: initialBranchServiceId,
    serviceName: initialServiceName,
  };

  const [selection, setSelection] =
    useState<BookingSelection>(initialSelection);

  const { loading, start } = useLoadingDelay(LOADING_MS);

  /**
   * Cambia un valor de la selección de reserva.
   *
   * @param field Campo a cambiar.
   * @param value Nuevo valor del campo.
   */
  function setField<Field extends keyof BookingSelection>(
    field: Field,
    value: BookingSelection[Field],
  ) {
    setSelection((current) => ({
      ...current,
      [field]: value,
    }));
  }

  /**
   * Selecciona un servicio de la sucursal y guarda su identificador de asignación.
   *
   * @param serviceId Slug del servicio.
   * @param branchServiceId Id de la asignación servicio-sucursal.
   * @param serviceName Nombre del servicio.
   */
  function chooseService(
    serviceId: string,
    branchServiceId: string,
    serviceName: string,
  ) {
    setSelection((current) => ({
      ...current,
      serviceId,
      branchServiceId,
      serviceName,
    }));
  }

  /**
   * Selecciona una fecha, limpia la hora seleccionada e inicia el estado de carga.
   *
   * @param iso Fecha en formato YYYY-MM-DD.
   */
  function chooseDate(iso: string) {
    setSelection((current) => ({
      ...current,
      date: iso,
      time: "",
    }));

    start();
  }

  /**
   * Selecciona un veterinario y limpia la fecha y hora previamente seleccionadas.
   *
   * @param vetId Identificador del veterinario, o "any".
   */
  function chooseVet(vetId: string) {
    setSelection((current) => ({
      ...current,
      vetId: vetId || ANY_VET_ID,
      date: "",
      time: "",
    }));
  }

  /**
   * Restaura la selección inicial de reserva.
   */
  function reset() {
    setSelection(initialSelection);
  }

  return {
    selection,
    loading,
    setField,
    chooseService,
    chooseDate,
    chooseVet,
    reset,
  };
}
