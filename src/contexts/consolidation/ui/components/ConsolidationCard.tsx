import { MoreHorizontal, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { TONE_OUTLINE } from "@contexts/shared/domain/schemas/StatusTone";
import {
  STAGE_LABELS,
  toneForStage,
} from "@contexts/consolidation/domain/schemas/consolidation/ConsolidationStages";
import type { ConsolidationListItem } from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";
import { formatDeparture } from "@contexts/consolidation/domain/departureDate";
import { CapacityMeter, VerificationMeter } from "./ConsolidationMeters";

interface Props {
  item: ConsolidationListItem;
  countryNames: Record<string, string>;
  createdLabel: string;
  /** Sin permiso de ver el detalle la tarjeta no se abre. */
  onOpen?: () => void;
  /** Sólo si se puede eliminar (permiso y etapa); sin él no hay menú. */
  onDelete?: () => void;
}

/** Un consolidado del listado en el celular: lo que en escritorio son ocho
 * columnas, apilado para leerse sin deslizar de lado. */
export function ConsolidationCard({ item, countryNames, createdLabel, onOpen, onDelete }: Props) {
  const { consolidation: c, totalLinearFeet, isOverCapacity } = item;
  const country = (code: string) => countryNames[code] ?? code;
  return (
    <div
      className={cn(
        "space-y-3 rounded-lg border bg-card p-3 shadow-xs",
        onOpen && "cursor-pointer active:bg-muted/40",
      )}
      onClick={onOpen}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-mono font-medium break-all text-primary">{c.folio}</p>
          <Badge variant="outline" className={cn("mt-1", TONE_OUTLINE[toneForStage(c.stage)])}>
            {STAGE_LABELS[c.stage]}
          </Badge>
        </div>
        {onDelete && (
          <div onClick={(e) => e.stopPropagation()}>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="icon"
                  variant="outline"
                  className="size-11 shrink-0"
                  aria-label={`Acciones del consolidado ${c.folio}`}
                >
                  <MoreHorizontal className="size-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  className="text-destructive focus:text-destructive"
                  onClick={onDelete}
                >
                  <Trash2 className="mr-2 size-4" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        )}
      </div>

      <div className="text-sm">
        <p className="break-words">
          {c.origin.label} → {c.destination.label}
        </p>
        <p className="text-xs text-muted-foreground">
          {country(c.origin.country)} → {country(c.destination.country)}
          {c.plannedDepartureAt && ` · Sale ${formatDeparture(c.plannedDepartureAt)}`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1 text-xs font-medium">Capacidad</p>
          <CapacityMeter
            totalLinearFeet={totalLinearFeet}
            capacityLinearFeet={c.capacityLinearFeet}
            isOverCapacity={isOverCapacity}
          />
        </div>
        <div>
          <p className="mb-1 text-xs font-medium">Verificación</p>
          <VerificationMeter orders={c.orders} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {c.orders.length} {c.orders.length === 1 ? "caja" : "cajas"} · Creado {createdLabel}
      </p>
    </div>
  );
}
