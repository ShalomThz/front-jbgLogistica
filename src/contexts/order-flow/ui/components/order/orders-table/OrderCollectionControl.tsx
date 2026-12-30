import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { useOrders } from "@contexts/sales/infrastructure/hooks/orders/userOrders";
import {
  COLLECTION_STATUSES,
  COLLECTION_STATUS_DESCRIPTIONS,
  COLLECTION_STATUS_LABELS,
  COLLECTION_STATUS_TONE,
  collectionWarnings,
  type CollectionStatus,
} from "@contexts/shared/domain/schemas/CollectionStatus";
import { TONE_FILL, TONE_OUTLINE } from "@contexts/shared/domain/schemas/StatusTone";
import { parseApiError } from "@contexts/shared/infrastructure/http/errors";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";

interface OrderCollectionControlProps {
  order: OrderListView;
  canEdit: boolean;
  /** Escribe la fecha y hora exactas del último cambio en vez de dejarlas en
   * el tooltip, que en pantalla táctil no aparece. */
  exactDate?: boolean;
}

/** Cuatro puntos, rellenos hasta el paso actual: dice que es un proceso y en
 * qué parte va, y lo separa a simple vista del chip de "Pago JBG". */
const StepDots = ({ status }: { status: CollectionStatus }) => {
  const current = COLLECTION_STATUSES.indexOf(status);
  const fill = TONE_FILL[COLLECTION_STATUS_TONE[status]];
  return (
    <span className="flex items-center gap-0.5" aria-label={`Paso ${current + 1} de ${COLLECTION_STATUSES.length}`}>
      {COLLECTION_STATUSES.map((s, i) => (
        <span key={s} className={cn("size-1.5 rounded-full", i <= current ? fill : "bg-muted-foreground/25")} />
      ))}
    </span>
  );
};

/** "hace 3 días · Ana", con la fecha exacta en el tooltip; con `exactDate`,
 * la fecha exacta escrita. Nada si nadie lo ha cambiado. */
const LastChange = ({ order, exactDate }: { order: OrderListView; exactDate: boolean }) => {
  const { updatedByName, updatedAt } = order.financials.collection;
  if (!updatedByName || !updatedAt) return null;
  const date = new Date(updatedAt);
  const exact = date.toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
  if (exactDate) {
    return (
      <span className="text-[11px] text-muted-foreground">
        {updatedByName} · {exact}
      </span>
    );
  }
  return (
    <span className="max-w-40 truncate text-[11px] text-muted-foreground" title={`${updatedByName} · ${exact}`}>
      {formatDistanceToNow(date, { addSuffix: true, locale: es })} · {updatedByName}
    </span>
  );
};

/**
 * El estatus de cobranza de la orden. Manual: se elige cualquiera. Si el
 * cambio tiene algo que conviene saber ("confirmado sin pagos"), se muestra
 * antes de guardar; si no, se guarda directo.
 */
export const OrderCollectionControl = ({ order, canEdit, exactDate = false }: OrderCollectionControlProps) => {
  const { changeCollectionStatus, isChangingCollectionStatus } = useOrders({ enabled: false });
  const [pending, setPending] = useState<{ status: CollectionStatus; warnings: string[] } | null>(null);
  const status = order.financials.collection.status;
  const tone = COLLECTION_STATUS_TONE[status];
  const next = COLLECTION_STATUSES[COLLECTION_STATUSES.indexOf(status) + 1];

  if (!canEdit) {
    return (
      <div className="flex flex-col items-start gap-0.5">
        <Badge variant="outline" className={cn("gap-1.5 text-xs", TONE_OUTLINE[tone])}>
          <StepDots status={status} />
          {COLLECTION_STATUS_LABELS[status]}
        </Badge>
        <LastChange order={order} exactDate={exactDate} />
      </div>
    );
  }

  const save = async (status: CollectionStatus) => {
    try {
      await changeCollectionStatus(order.id, { status });
      setPending(null);
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  const choose = (chosen: CollectionStatus) => {
    if (chosen === status) return;
    const warnings = collectionWarnings(order, chosen);
    if (warnings.length > 0) {
      setPending({ status: chosen, warnings });
      return;
    }
    void save(chosen);
  };

  const billed = order.financials.totalBilled;

  return (
    <div className="flex flex-col items-start gap-0.5">
      <Select value={status} onValueChange={(v) => choose(v as CollectionStatus)} disabled={isChangingCollectionStatus}>
        <SelectTrigger size="sm" className={cn("min-w-36 gap-1.5 text-xs shadow-none", TONE_OUTLINE[tone])}>
          {/* Contenido propio: sin él, el trigger repetiría la descripción del item. */}
          <SelectValue>
            <span className="flex items-center gap-1.5">
              <StepDots status={status} />
              {COLLECTION_STATUS_LABELS[status]}
            </span>
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {COLLECTION_STATUSES.map((s, i) => (
            <SelectItem key={s} value={s} className={cn("items-start", s === next && "bg-accent/50")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", TONE_FILL[COLLECTION_STATUS_TONE[s]])} />
              <span className="flex flex-col">
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  {i + 1}. {COLLECTION_STATUS_LABELS[s]}
                  {s === next && <span className="text-[10px] font-normal text-muted-foreground">siguiente</span>}
                </span>
                <span className="text-[11px] text-muted-foreground">{COLLECTION_STATUS_DESCRIPTIONS[s]}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <LastChange order={order} exactDate={exactDate} />

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Cambiar cobranza</DialogTitle>
            <DialogDescription asChild>
              <div className="space-y-3">
                <div className="space-y-1 rounded-md border bg-muted/40 p-2 text-xs text-foreground">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">Orden</span>
                    <span className="font-medium">{order.references.orderNumber ?? "—"}</span>
                  </div>
                  {billed && (
                    <div className="flex justify-between gap-2">
                      <span className="text-muted-foreground">Total facturado</span>
                      <span className="font-medium">
                        ${billed.amount.toFixed(2)} {billed.currency}
                      </span>
                    </div>
                  )}
                  {pending && (
                    <div className="flex items-center justify-end gap-1.5 pt-1 font-medium">
                      {COLLECTION_STATUS_LABELS[status]}
                      <ArrowRight className="size-3" />
                      {COLLECTION_STATUS_LABELS[pending.status]}
                    </div>
                  )}
                </div>
                <ul className="list-disc space-y-1 pl-4">
                  {pending?.warnings.map((w) => <li key={w}>{w}</li>)}
                </ul>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPending(null)} disabled={isChangingCollectionStatus}>
              Cancelar
            </Button>
            <Button onClick={() => pending && void save(pending.status)} disabled={isChangingCollectionStatus}>
              {isChangingCollectionStatus ? "Guardando..." : "Cambiar de todos modos"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
