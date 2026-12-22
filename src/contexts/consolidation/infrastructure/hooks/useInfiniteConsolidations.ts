import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import type { Direction, Filter } from "@contexts/shared/domain/services/CreateCriteriaSchema";
import type { FindConsolidationsResponse } from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";
import { consolidationRepository } from "@contexts/consolidation/infrastructure/services/consolidationRepository";
import { consolidationKeys } from "./consolidationKeys";

interface UseInfiniteConsolidationsOptions {
  /** Tamaño de cada página, no un tope: `fetchNextPage` sigue hasta el final. */
  pageSize?: number;
  filters?: Filter[];
  order?: { field: string; direction: Direction };
  search?: string;
}

/**
 * El listado de consolidados por páginas, para las vistas que deben poder
 * llegar a todos (el calendario) en vez de cortar en un límite fijo. Cuelga
 * de `consolidationKeys.lists()`: las mutaciones que invalidan el listado
 * también lo invalidan.
 */
export const useInfiniteConsolidations = ({
  pageSize = 100,
  filters = [],
  order,
  search,
}: UseInfiniteConsolidationsOptions = {}) => {
  const query = useInfiniteQuery<FindConsolidationsResponse>({
    queryKey: consolidationKeys.infinite({ limit: pageSize, filters, order, search }),
    queryFn: ({ pageParam }) =>
      consolidationRepository.find({
        filters,
        order,
        search,
        limit: pageSize,
        offset: pageParam as number,
      }),
    initialPageParam: 0,
    // Con `data` vacío el offset no avanzaría y se pediría la misma página:
    // pasa si se borra un consolidado entre el conteo y la lectura.
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasMore && lastPage.data.length > 0
        ? lastPage.pagination.offset + lastPage.data.length
        : undefined,
    // Al cambiar de mes o de país se ve lo anterior mientras llega lo nuevo,
    // como en `useConsolidations`.
    placeholderData: keepPreviousData,
  });

  return {
    consolidations: query.data?.pages.flatMap((p) => p.data) ?? [],
    total: query.data?.pages[0]?.pagination.total ?? 0,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: query.hasNextPage,
    fetchNextPage: query.fetchNextPage,
    /** Falló la carga de una página siguiente (las anteriores siguen). */
    isFetchNextPageError: query.isFetchNextPageError,
    refetch: query.refetch,
    error: query.error?.message ?? null,
  };
};
