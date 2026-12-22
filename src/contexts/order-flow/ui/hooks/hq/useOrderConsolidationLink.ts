import { useCallback, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { DimensionsPrimitives } from "@contexts/shared/domain/schemas/Dimensions";
import {
  calculateLinearFeet,
  DEFAULT_LINEAR_FEET_DIVISOR,
} from "@contexts/consolidation/domain/calculateLinearFeet";
import { consolidationRepository } from "@contexts/consolidation/infrastructure/services/consolidationRepository";
import { consolidationKeys } from "@contexts/consolidation/infrastructure/hooks/consolidationKeys";
import {
  linkOrderToConsolidationWithRetries,
  type PendingConsolidationLink,
} from "@contexts/consolidation/application/linkOrderToConsolidation";
import {
  clearPendingConsolidationLink,
  savePendingConsolidationLink,
} from "@contexts/consolidation/infrastructure/pendingConsolidationLinks";

export type ConsolidationLinkStatus =
  | { phase: "idle" }
  | { phase: "linking" }
  | { phase: "linked" }
  | { phase: "failed"; message: string };

/**
 * Dispara, al terminar el wizard de una orden HQ, el mismo "agregar a
 * consolidado" que ya existe en Consolidados — ver
 * `linkOrderToConsolidation`. El usuario eligió el consolidado al capturar
 * la orden (`OrderReferencesCard`); el back nunca se entera de eso al
 * crearla, así que esto lo completa como un segundo paso, después.
 *
 * `trigger` se llama una sola vez por orden (justo cuando `fulfilledShipment`
 * queda listo); `retry` repite el último intento a mano si falló.
 */
export function useOrderConsolidationLink() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ConsolidationLinkStatus>({
    phase: "idle",
  });
  const triggeredForOrderRef = useRef<string | null>(null);
  const lastAttemptRef = useRef<{
    orderId: string;
    consolidationId: string;
    dimensions: DimensionsPrimitives;
  } | null>(null);

  const run = useCallback(
    async (orderId: string, consolidationId: string, dimensions: DimensionsPrimitives) => {
      setStatus({ phase: "linking" });

      // El divisor es del consolidado elegido, no uno genérico: sólo se usa
      // si falla la lectura (consolidado borrado entretanto, red caída).
      const divisor = await consolidationRepository
        .getById(consolidationId)
        .then((r) => r.consolidation.linearFeetDivisor)
        .catch(() => DEFAULT_LINEAR_FEET_DIVISOR);

      // El back exige `linearFeet` positivo (no sólo no-negativo): con
      // dimensiones chicas y un divisor grande, el cálculo puede redondear a
      // 0 (ver el comentario de `calculateLinearFeet`) y el request fallaría
      // antes de llegar a la red, algo que reintentar no arregla.
      const link: PendingConsolidationLink = {
        orderId,
        consolidationId,
        linearFeet: Math.max(calculateLinearFeet(dimensions, divisor), 0.01),
        section: null,
      };

      savePendingConsolidationLink(link);
      const result = await linkOrderToConsolidationWithRetries(link);
      if (result.status === "linked") {
        clearPendingConsolidationLink(orderId);
        // Como "Agregar órdenes" en Consolidados: el consolidado, sus
        // métricas, el listado y el calendario cambiaron.
        void queryClient.invalidateQueries({ queryKey: consolidationKeys.all });
        setStatus({ phase: "linked" });
      } else {
        setStatus({ phase: "failed", message: result.message });
      }
    },
    [queryClient],
  );

  const trigger = useCallback(
    (orderId: string, consolidationId: string, dimensions: DimensionsPrimitives) => {
      if (triggeredForOrderRef.current === orderId) return;
      triggeredForOrderRef.current = orderId;
      lastAttemptRef.current = { orderId, consolidationId, dimensions };
      void run(orderId, consolidationId, dimensions);
    },
    [run],
  );

  const retry = useCallback(() => {
    const last = lastAttemptRef.current;
    if (!last) return;
    void run(last.orderId, last.consolidationId, last.dimensions);
  }, [run]);

  return { consolidationLinkStatus: status, triggerConsolidationLink: trigger, retryConsolidationLink: retry };
}
