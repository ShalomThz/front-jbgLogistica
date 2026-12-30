/**
 * Única fuente de las llaves de React Query de consolidados (mismo patrón que
 * `tariffKeys`): lecturas, escrituras e invalidaciones no pueden divergir.
 */

import type { Direction, Filter } from "@contexts/shared/domain/services/CreateCriteriaSchema";

interface ListArgs {
  page: number;
  limit: number;
  filters: Filter[];
  order?: { field: string; direction: Direction };
  search?: string;
}

export const consolidationKeys = {
  all: ["consolidations"] as const,
  lists: () => [...consolidationKeys.all, "list"] as const,
  list: (args: ListArgs) => [...consolidationKeys.lists(), args] as const,
  /** El listado que se carga por páginas hasta el final (`useInfiniteConsolidations`). */
  infinite: (args: Omit<ListArgs, "page">) =>
    [...consolidationKeys.lists(), "infinite", args] as const,
  /** Métricas del listado. Cuelgan de `all`: toda mutación las invalida. */
  stats: () => [...consolidationKeys.all, "stats"] as const,
  detail: (id: string) => [...consolidationKeys.all, "detail", id] as const,
  /** Quienes pueden verificar; no depende de ningún consolidado. */
  verifiers: () => [...consolidationKeys.all, "verifiers"] as const,
  /** Las órdenes que se pueden cargar. Cuelgan de `all`: agregar o quitar
   * órdenes de un consolidado también las invalida. `orderNumber` es el
   * buscador dedicado por número exacto, aparte de `search` (texto libre). */
  availableOrders: (
    search: string,
    orderNumber: string,
    country: string | null,
  ) =>
    [
      ...consolidationKeys.all,
      "available-orders",
      search,
      orderNumber,
      country,
    ] as const,
};
