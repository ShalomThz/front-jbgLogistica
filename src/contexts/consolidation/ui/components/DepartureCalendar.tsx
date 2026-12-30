import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday,
  startOfDay,
  startOfWeek,
} from "date-fns";
import { es } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge, Button, Card, CardContent } from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import type { Filter } from "@contexts/shared/domain/services/CreateCriteriaSchema";
import { TONE_OUTLINE } from "@contexts/shared/domain/schemas/StatusTone";
import {
  STAGE_LABELS,
  toneForStage,
} from "@contexts/consolidation/domain/schemas/consolidation/ConsolidationStages";
import type { ConsolidationPrimitives } from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";
import { departureToInput } from "@contexts/consolidation/domain/departureDate";
import { useInfiniteConsolidations } from "@contexts/consolidation/infrastructure/hooks/useInfiniteConsolidations";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

interface Props {
  /** Código ISO del país elegido, o "all". */
  country: string;
  canView: boolean;
  /** Primer día del mes visible. Lo guarda la página: la pestaña se desmonta
   * al cambiar a "Consolidados" y aquí se perdería. */
  month: Date;
  onMonthChange: (month: Date) => void;
}

/**
 * Salidas planeadas por mes, de lunes a domingo, más los consolidados abiertos
 * que todavía no tienen fecha. Los días de los meses vecinos que se ven en la
 * cuadrícula también traen sus salidas.
 */
export const DepartureCalendar = ({ country, canView, month, onMonthChange }: Props) => {
  const navigate = useNavigate();

  const gridStart = startOfWeek(month, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(endOfMonth(month), { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const countryFilters: Filter[] =
    country === "all"
      ? []
      : [{ field: "destination.country", filterOperator: "=", value: country }];

  // `plannedDepartureAt` se guarda como string ISO: se compara con `>=`/`<`
  // (BETWEEN convierte a Date y no coincide). Medianoche local de cada borde.
  // El mes se carga completo, página por página: una salida que no se
  // pinta es una salida que nadie ve.
  const dated = useInfiniteConsolidations({
    filters: [
      ...countryFilters,
      {
        field: "plannedDepartureAt",
        filterOperator: ">=",
        value: gridStart.toISOString(),
      },
      {
        field: "plannedDepartureAt",
        filterOperator: "<",
        value: addDays(startOfDay(gridEnd), 1).toISOString(),
      },
    ],
    order: { field: "plannedDepartureAt", direction: "ASC" },
  });

  // Los sin fecha van por páginas a mano ("Cargar más"): es una lista, no
  // una cuadrícula que tenga que estar completa.
  const undated = useInfiniteConsolidations({
    filters: [
      ...countryFilters,
      { field: "plannedDepartureAt", filterOperator: "IS_NULL", value: null },
      { field: "stage", filterOperator: "!=", value: "CONCILIADO" },
    ],
    order: { field: "createdAt", direction: "DESC" },
  });

  // Se detiene al fallar: `hasNextPage` sigue en true tras un error y, sin
  // este corte, se reintentaría sin fin. Sigue con "Reintentar".
  const { hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = dated;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage && !isFetchNextPageError) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  const byDay = useMemo(() => {
    const map = new Map<string, ConsolidationPrimitives[]>();
    for (const { consolidation } of dated.consolidations) {
      const day = departureToInput(consolidation.plannedDepartureAt);
      if (!day) continue;
      map.set(day, [...(map.get(day) ?? []), consolidation]);
    }
    return map;
  }, [dated.consolidations]);

  // Los días del mes visible con salidas, en orden, para la lista del celular.
  const agendaDays = days
    .filter((day) => isSameMonth(day, month))
    .map((day) => ({ day, items: byDay.get(format(day, "yyyy-MM-dd")) ?? [] }))
    .filter(({ items }) => items.length > 0);

  const open = (id: string) => {
    if (canView) navigate(`/consolidations/${id}`);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Mes anterior"
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          <ChevronLeft className="size-4" />
        </Button>
        <h2 className="text-lg font-semibold capitalize">
          {format(month, "MMMM yyyy", { locale: es })}
        </h2>
        <Button
          variant="outline"
          size="icon"
          aria-label="Mes siguiente"
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          <ChevronRight className="size-4" />
        </Button>
      </div>

      {dated.error && (
        <div className="flex items-center gap-2 text-sm text-destructive">
          <p>
            {isFetchNextPageError
              ? "No se pudieron cargar todas las salidas de este periodo."
              : dated.error}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void (isFetchNextPageError ? fetchNextPage() : dated.refetch())}
          >
            Reintentar
          </Button>
        </div>
      )}

      {/* En el celular las 7 columnas no caben: lista de los días del mes que
          tienen salidas. Escritorio conserva la cuadrícula. */}
      <div className={cn("space-y-3 transition-opacity md:hidden", dated.isFetching && "opacity-60")}>
        {agendaDays.length === 0 ? (
          <p className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
            {dated.isLoading ? "Cargando salidas..." : "Sin salidas planeadas este mes."}
          </p>
        ) : (
          agendaDays.map(({ day, items }) => (
            <Card key={day.toISOString()} className="gap-0 py-0">
              <CardContent className="p-0">
                <p
                  className={cn(
                    "border-b px-3 py-2 text-sm font-semibold first-letter:uppercase",
                    isToday(day) && "text-primary",
                  )}
                >
                  {format(day, "EEEE d 'de' MMMM", { locale: es })}
                  {isToday(day) && " · Hoy"}
                </p>
                <ul className="divide-y">
                  {items.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        disabled={!canView}
                        onClick={() => open(c.id)}
                        className="flex min-h-11 w-full items-center justify-between gap-3 px-3 py-2 text-left active:bg-muted/40 disabled:cursor-default"
                      >
                        <span className="min-w-0">
                          <span className="block font-mono text-sm font-medium break-all">
                            {c.folio}
                          </span>
                          <span className="block text-xs break-words text-muted-foreground">
                            {c.origin.label} → {c.destination.label}
                          </span>
                        </span>
                        <Badge
                          variant="outline"
                          className={cn("shrink-0", TONE_OUTLINE[toneForStage(c.stage)])}
                        >
                          {STAGE_LABELS[c.stage]}
                        </Badge>
                      </button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Card className="hidden py-0 md:flex">
        <CardContent
          className={cn(
            "overflow-x-auto p-0 transition-opacity",
            dated.isFetching && "opacity-60",
          )}
        >
          <div className="grid min-w-[42rem] grid-cols-7">
            {WEEKDAYS.map((d) => (
              <div
                key={d}
                className="border-b px-2 py-1.5 text-center text-xs font-medium text-muted-foreground"
              >
                {d}
              </div>
            ))}
            {days.map((day) => {
              const key = format(day, "yyyy-MM-dd");
              const items = byDay.get(key) ?? [];
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-24 space-y-1 border-r border-b p-1.5 [&:nth-child(7n)]:border-r-0",
                    !isSameMonth(day, month) && "bg-muted/40 text-muted-foreground",
                  )}
                >
                  <p
                    className={cn(
                      "text-xs",
                      isToday(day) &&
                        "inline-flex size-5 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground",
                    )}
                  >
                    {format(day, "d")}
                  </p>
                  {items.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={!canView}
                      onClick={() => open(c.id)}
                      title={`${c.origin.label} → ${c.destination.label} · ${STAGE_LABELS[c.stage]}`}
                      className="block w-full text-left disabled:cursor-default"
                    >
                      <Badge
                        variant="outline"
                        className={cn(
                          "w-full justify-start truncate font-mono text-[11px]",
                          TONE_OUTLINE[toneForStage(c.stage)],
                        )}
                      >
                        {c.folio}
                      </Badge>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold">
          Sin fecha de salida
          {undated.total > 0 && (
            <span className="ml-1.5 font-normal text-muted-foreground">({undated.total})</span>
          )}
        </h3>
        {undated.error && <p className="text-sm text-destructive">{undated.error}</p>}
        {undated.isLoading || undated.error ? null : undated.consolidations.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todos los consolidados abiertos tienen fecha.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {undated.consolidations.map(({ consolidation: c }) => (
              <button
                key={c.id}
                type="button"
                disabled={!canView}
                onClick={() => open(c.id)}
                title={`${c.origin.label} → ${c.destination.label}`}
                className="disabled:cursor-default"
              >
                <Badge
                  variant="outline"
                  className={cn("font-mono", TONE_OUTLINE[toneForStage(c.stage)])}
                >
                  {c.folio} · {STAGE_LABELS[c.stage]}
                </Badge>
              </button>
            ))}
          </div>
        )}
        {undated.hasNextPage && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => void undated.fetchNextPage()}
            disabled={undated.isFetchingNextPage}
          >
            {undated.isFetchingNextPage
              ? "Cargando..."
              : `Cargar más (${undated.consolidations.length} de ${undated.total})`}
          </Button>
        )}
      </div>
    </div>
  );
};
