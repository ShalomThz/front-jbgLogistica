import { useState } from "react";
import { toast } from "sonner";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { useOrders } from "@contexts/sales/infrastructure/hooks/orders/userOrders";
import {
  COLLECTION_STATUSES,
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
}

/** Quién lo cambió y cuándo, para el tooltip. */
const lastChange = (order: OrderListView): string | undefined => {
  const { updatedByName, updatedAt } = order.financials.collection;
  if (!updatedByName || !updatedAt) return undefined;
  const when = new Date(updatedAt).toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
  return `${updatedByName} · ${when}`;
};

/**
 * El estatus de cobranza de la orden. Manual: se elige cualquiera. Si el
 * cambio tiene algo que conviene saber ("confirmado sin pagos"), se muestra
 * antes de guardar; si no, se guarda directo.
 */
export const OrderCollectionControl = ({ order, canEdit }: OrderCollectionControlProps) => {
  const { changeCollectionStatus, isChangingCollectionStatus } = useOrders({ enabled: false });
  const [pending, setPending] = useState<{ status: CollectionStatus; warnings: string[] } | null>(null);
  const status = order.financials.collection.status;
  const tone = COLLECTION_STATUS_TONE[status];

  if (!canEdit) {
    return (
      <Badge variant="outline" className={cn("text-xs", TONE_OUTLINE[tone])} title={lastChange(order)}>
        {COLLECTION_STATUS_LABELS[status]}
      </Badge>
    );
  }

  const save = async (next: CollectionStatus) => {
    try {
      await changeCollectionStatus(order.id, { status: next });
      setPending(null);
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  const choose = (next: CollectionStatus) => {
    if (next === status) return;
    const warnings = collectionWarnings(order, next);
    if (warnings.length > 0) {
      setPending({ status: next, warnings });
      return;
    }
    void save(next);
  };

  return (
    <>
      <Select
        value={status}
        onValueChange={(v) => choose(v as CollectionStatus)}
        disabled={isChangingCollectionStatus}
      >
        <SelectTrigger
          size="sm"
          title={lastChange(order)}
          className={cn("min-w-32 text-xs shadow-none", TONE_OUTLINE[tone])}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {COLLECTION_STATUSES.map((s) => (
            <SelectItem key={s} value={s} className="text-xs">
              <span className={cn("size-2 rounded-full", TONE_FILL[COLLECTION_STATUS_TONE[s]])} />
              {COLLECTION_STATUS_LABELS[s]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              ¿Cambiar a "{pending ? COLLECTION_STATUS_LABELS[pending.status] : ""}"?
            </DialogTitle>
            <DialogDescription asChild>
              <ul className="list-disc space-y-1 pl-4">
                {pending?.warnings.map((w) => <li key={w}>{w}</li>)}
              </ul>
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
    </>
  );
};
