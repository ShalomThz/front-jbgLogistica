import { consolidationRepository } from "@contexts/consolidation/infrastructure/services/consolidationRepository";
import { ApiError } from "@contexts/shared/infrastructure/http/errors";

export interface PendingConsolidationLink {
  orderId: string;
  consolidationId: string;
  linearFeet: number;
  section: string | null;
}

export type LinkOrderToConsolidationResult =
  | { status: "linked" }
  | { status: "failed"; retryable: boolean; message: string };

const ALREADY_LINKED_PATTERN = /already in consolidation/i;

/**
 * Agrega una orden a un consolidado reusando el mismo endpoint que
 * "Agregar órdenes" en Consolidados — no hay ruta nueva ni cambio al dominio.
 *
 * El back ya tolera reintentos sobre el mismo par orden+consolidado (ver
 * `AddOrdersToConsolidationUseCase`): un 400 "already in consolidation"
 * significa que un intento anterior sí llegó a buen puerto aunque esta
 * sesión no haya visto la respuesta, así que se trata como éxito.
 */
export async function linkOrderToConsolidation(
  link: PendingConsolidationLink,
): Promise<LinkOrderToConsolidationResult> {
  try {
    await consolidationRepository.addOrders(link.consolidationId, {
      orders: [
        {
          orderId: link.orderId,
          linearFeet: link.linearFeet,
          section: link.section,
        },
      ],
    });
    return { status: "linked" };
  } catch (error) {
    if (
      error instanceof ApiError &&
      ALREADY_LINKED_PATTERN.test(error.message)
    ) {
      return { status: "linked" };
    }
    // El controlador manda cualquier rechazo de negocio (sellado, orden ya en
    // otro consolidado, no encontrada, etc.) como 400 con el mensaje real —
    // ver AddOrdersToConsolidationController. Eso no es transitorio: insistir
    // solo, sin que cambie nada, no lo va a resolver.
    const retryable = !(error instanceof ApiError && error.status === 400);
    const message =
      error instanceof Error ? error.message : "Error desconocido";
    return { status: "failed", retryable, message };
  }
}

const RETRY_DELAYS_MS = [1_000, 2_000, 4_000];

/**
 * `linkOrderToConsolidation` con reintentos automáticos para fallas
 * transitorias (red, 5xx). Un rechazo de negocio (400) sube de inmediato sin
 * reintentarse solo, para que la pantalla ofrezca "Reintentar" a mano en vez
 * de insistir en algo que no va a cambiar.
 */
export async function linkOrderToConsolidationWithRetries(
  link: PendingConsolidationLink,
): Promise<LinkOrderToConsolidationResult> {
  let result = await linkOrderToConsolidation(link);
  for (const delay of RETRY_DELAYS_MS) {
    if (result.status === "linked" || !result.retryable) return result;
    await new Promise((resolve) => setTimeout(resolve, delay));
    result = await linkOrderToConsolidation(link);
  }
  return result;
}
