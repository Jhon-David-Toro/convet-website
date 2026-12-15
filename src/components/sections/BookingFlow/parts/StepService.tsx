import { SERVICE_SUBTITLE_NOTE } from "../BookingFlow.constants";
import type { StepServiceProps } from "../BookingFlow.types";
import { serviceOptions } from "../BookingFlow.utils";
import { OptionList } from "./OptionList";

/**
 * Paso 2: qué servicio necesita la mascota, con un consejo para agregar cada vacuna pendiente a la misma visita.
 *
 * @param props Props del componente, véase {@link StepServiceProps}.
 * @param props.selection Qué se eligió hasta ahora.
 * @param props.setField Cambia un valor de la selección.
 * @param props.pet Mascota elegida.
 * @param props.branchServices Servicios ofrecidos por la sucursal.
 * @param props.chooseService Selecciona un servicio de la sucursal.
 * @returns El elemento renderizado.
 */
export function StepService({
  selection,
  branchServices,
  chooseService,
}: StepServiceProps) {
  if (branchServices.length === 0) {
    return (
      <p>
        Esta sucursal no tiene servicios disponibles para reservar en línea.
      </p>
    );
  }

  return (
    <>
      <OptionList
        name="service"
        label={SERVICE_SUBTITLE_NOTE}
        options={serviceOptions(branchServices)}
        value={selection.serviceId}
        onChange={(id) => {
          const bs = branchServices.find((b) => b.service.slug === id);
          if (bs) {
            chooseService(bs.service.slug, bs.idBranchService, bs.service.name);
          }
        }}
      />
    </>
  );
}
