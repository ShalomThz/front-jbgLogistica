import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { orderProgress } from "@contexts/order-flow/domain/services/orderProgress";
import { TONE_ROW } from "@contexts/shared/domain/schemas/StatusTone";
import { Button } from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { CarrierLogo } from "@contexts/shared/ui/components/CarrierLogo";
import { labelCreationOf } from "@contexts/shipping/domain/schemas/shipment/ShipmentStatuses";
import { MapPin, MoreHorizontal } from "lucide-react";
import { OrderProgressBar } from "../OrderProgressBar";
import { orderReferenceLabel } from "../orderActions";
import { CurrencyAmount } from "./CurrencyAmount";
import { OrderPaymentControl } from "./OrderPaymentControl";
import { OrderCollectionControl } from "./OrderCollectionControl";
import type { OrderDataAccess } from "./orderTableColumns";

interface OrderCardProps {
  order: OrderListView;
  isHighlighted?: boolean;
  canEdit: boolean;
  canEditHQ: boolean;
  /** Los mismos permisos de datos que las columnas de la tabla. */
  access: OrderDataAccess;
  onOpenDetail: (order: OrderListView) => void;
  /** Abre la hoja de acciones, que es una sola para toda la lista. */
  onOpenActions: (order: OrderListView) => void;
}

const stopPropagation = (e: React.MouseEvent) => e.stopPropagation();

/** El número de guía, o por qué todavía no hay. */
const guideLine = (order: OrderListView): string => {
  const shipment = order.shipment;
  if (shipment?.label?.trackingNumber) return `Guía ${shipment.label.trackingNumber}`;
  if (shipment && labelCreationOf(shipment) === "pending") return "Guía en creación…";
  return "No. de guía no disponible";
};

export const OrderCard = ({
  order,
  isHighlighted,
  canEdit,
  canEditHQ,
  access,
  onOpenDetail,
  onOpenActions,
}: OrderCardProps) => {
  const trackingUrl = order.shipment?.label?.trackingUrl;
  const createdAt = new Date(order.createdAt);

  return (
    <div
      className={cn(
        "cursor-pointer space-y-3 rounded-lg border p-3",
        isHighlighted && "animate-flash-order",
        // Misma regla que las filas de la tabla: el tinte sale del tono, no del
        // estatus de la orden. Ver ROW_CLASS en OrdersTable.
        TONE_ROW[orderProgress(order).tone],
        order.status === "CANCELLED" && "opacity-60",
      )}
      onClick={() => onOpenDetail(order)}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <CarrierLogo
            name={order.shipment?.provider?.providerName}
            className="size-10 shrink-0 rounded object-contain"
          />
          <div className="min-w-0 truncate font-medium">
            {order.shipment?.provider?.providerName ?? "—"}
          </div>
        </div>
        <OrderProgressBar order={order} className="shrink-0 items-end" />
      </div>

      {/* A todo el ancho: una guía de 22 dígitos no cabe junto a la barra. */}
      <div className="flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
        <span className="break-all">{guideLine(order)}</span>
        {trackingUrl && (
          <a
            href={trackingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-1 font-medium text-primary hover:underline"
            onClick={stopPropagation}
          >
            <MapPin className="size-3.5" />
            Ver rastreo
          </a>
        )}
      </div>

      <div className="space-y-1 text-sm">
        <div className="break-words">
          {order.origin.name} → {order.destination.name}
        </div>
        <div className="text-xs text-muted-foreground">
          {order.destination.address.city}, {order.destination.address.province}
        </div>
        <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
          {order.references.orderNumber && <span>JBG {order.references.orderNumber}</span>}
          {order.references.partnerOrderNumber && (
            <span>Agente {order.references.partnerOrderNumber}</span>
          )}
        </div>
        <div className="truncate text-xs text-muted-foreground">
          {order.createdBy.name} · {order.store.name} ·{" "}
          {createdAt.toLocaleDateString("es-MX")}{" "}
          {createdAt.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}
        </div>
      </div>

      <div className="flex items-end justify-between gap-2 border-t pt-2 text-sm">
        {access.financials && (
          <div>
            <div className="text-xs text-muted-foreground">Total guías</div>
            <CurrencyAmount
              money={order.financials.totalPrice}
              date={createdAt}
              align="start"
            />
          </div>
        )}
        <div className="ml-auto text-right">
          <div className="text-xs text-muted-foreground">Total facturado</div>
          <CurrencyAmount
            money={order.financials.totalBilled}
            emptyLabel="—"
            align="end"
          />
        </div>
      </div>

      <div
        className="flex items-center justify-between gap-2"
        onClick={stopPropagation}
      >
        {/* Con etiqueta: dos chips mudos juntos se confundían entre sí. */}
        <div className="flex flex-wrap items-start gap-3">
          <div className="space-y-1">
            <div className="text-[11px] text-muted-foreground">Pago JBG</div>
            <OrderPaymentControl order={order} canEdit={canEdit} />
          </div>
          {access.collection && (
            <div className="space-y-1">
              <div className="text-[11px] text-muted-foreground">Cobranza</div>
              <OrderCollectionControl order={order} canEdit={canEditHQ} />
            </div>
          )}
        </div>
        <Button
          variant="outline"
          size="icon"
          className="size-11 shrink-0"
          aria-label={`Acciones de la orden ${orderReferenceLabel(order.references) || order.id}`}
          onClick={() => onOpenActions(order)}
        >
          <MoreHorizontal className="size-5" />
        </Button>
      </div>
    </div>
  );
};
