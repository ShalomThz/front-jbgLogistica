import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  linkOrderToConsolidationWithRetries,
} from "@contexts/consolidation/application/linkOrderToConsolidation";
import {
  clearPendingConsolidationLink,
  listPendingConsolidationLinks,
} from "@contexts/consolidation/infrastructure/pendingConsolidationLinks";
import { consolidationKeys } from "@contexts/consolidation/infrastructure/hooks/consolidationKeys";

/**
 * Red de seguridad para el link orden→consolidado que se intenta sólo desde
 * la pantalla de éxito del wizard (`useOrderConsolidationLink`): si se perdió
 * la conexión o se recargó antes de que terminaran los reintentos, el intento
 * sigue en localStorage. Montado una vez en /orders, lo retoma al volver.
 */
export function useFlushPendingConsolidationLinks() {
  const queryClient = useQueryClient();
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const pending = listPendingConsolidationLinks();
    if (pending.length === 0) return;

    void (async () => {
      for (const link of pending) {
        const result = await linkOrderToConsolidationWithRetries(link);
        if (result.status === "linked") {
          clearPendingConsolidationLink(link.orderId);
          void queryClient.invalidateQueries({ queryKey: consolidationKeys.all });
          toast.success("Una orden pendiente se agregó a su consolidado");
        } else if (!result.retryable) {
          // Rechazo de negocio (sellado, ya en otro consolidado...): seguir
          // reintentando solo no lo resuelve. Se limpia para no insistir en
          // cada visita; el aviso queda como pista de que hace falta revisar.
          clearPendingConsolidationLink(link.orderId);
          toast.error("Una orden no se pudo agregar a su consolidado", {
            description: result.message,
          });
        }
        // Transitorio y agotado: se deja en localStorage para el próximo intento.
      }
    })();
  }, [queryClient]);
}
