import { CircleCheck, Clock, TriangleAlert } from "lucide-react";
import type { StatusTone } from "@contexts/shared/domain/schemas/StatusTone";
import { STAGE_LABELS as SHIPMENT_STAGE_LABELS } from "@contexts/shipping/domain/schemas/shipment/ShipmentStages";
import {
  SHIPMENT_STATUS_LABELS,
  SHIPMENT_STATUS_TONE,
} from "@contexts/shipping/domain/schemas/shipment/ShipmentStatuses";
import {
  VERIFICATION_LABELS,
  VERIFICATION_TONE,
  type ConsolidatedOrderDetailPrimitives,
  type ConsolidatedOrderVerificationStatus,
} from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";

/** La revisión que captura quien verifica para cada orden del consolidado. El
 * orden es el de las opciones del select. */
export const VERIFICATION_CONFIG: Record<
  ConsolidatedOrderVerificationStatus,
  { label: string; tone: StatusTone; icon: React.ElementType }
> = {
  REVIEWED: { label: VERIFICATION_LABELS.REVIEWED, tone: VERIFICATION_TONE.REVIEWED, icon: CircleCheck },
  PENDING: { label: VERIFICATION_LABELS.PENDING, tone: VERIFICATION_TONE.PENDING, icon: Clock },
  ALERT: { label: VERIFICATION_LABELS.ALERT, tone: VERIFICATION_TONE.ALERT, icon: TriangleAlert },
};

export const VERIFICATION_OPTIONS = Object.keys(
  VERIFICATION_CONFIG,
) as ConsolidatedOrderVerificationStatus[];

/** "Rastreo" sale del envío, con el mismo vocabulario y color que el resto de
 * la app (`orderProgress`): la etapa dice dónde está, el estatus de quién es la
 * pelota, y una incidencia abierta lo vuelve problema. */
export function rastreoFor(
  o: Pick<
    ConsolidatedOrderDetailPrimitives,
    "orderStatus" | "shipmentStage" | "shipmentStatus" | "hasShipmentIncident"
  >,
): { label: string; tone: StatusTone } {
  // Los cortes ganan sobre cualquier avance.
  if (o.orderStatus === "CANCELLED" || o.shipmentStatus === "CANCELLED") {
    return { label: "Cancelada", tone: "stopped" };
  }
  if (o.shipmentStatus === "RETURNED") {
    return { label: SHIPMENT_STATUS_LABELS.RETURNED, tone: "stopped" };
  }
  if (!o.shipmentStatus) return { label: "Sin envío", tone: "draft" };
  // Envío en borrador: todavía no arranca el recorrido, no hay etapa.
  if (!o.shipmentStage) {
    return { label: SHIPMENT_STATUS_LABELS[o.shipmentStatus], tone: "draft" };
  }
  return {
    label: SHIPMENT_STAGE_LABELS[o.shipmentStage],
    tone: o.hasShipmentIncident ? "stopped" : SHIPMENT_STATUS_TONE[o.shipmentStatus],
  };
}
