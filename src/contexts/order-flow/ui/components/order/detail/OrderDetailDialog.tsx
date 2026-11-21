import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { PAYMENT_METHOD_LABELS } from "@contexts/shared/domain/schemas/PaymentMethod";
import {
  PAYMENT_STATUS_LABELS,
  acceptsPayments,
  resolveBilledBalance,
  resolvePaymentStatus,
} from "@contexts/shared/domain/schemas/PaymentStatus";
import {
  orderProgress,
  orderTimelineStages,
} from "@contexts/order-flow/domain/services/orderProgress";
import {
  TONE_FILL,
  TONE_OUTLINE,
  TONE_TEXT,
} from "@contexts/shared/domain/schemas/StatusTone";
import { INCIDENT_LABELS } from "@contexts/shipping/domain/schemas/shipment/ShipmentStages";
import {
  FINISHED_SHIPMENT_STATUSES,
  isBeforeSale,
  labelCreationOf,
} from "@contexts/shipping/domain/schemas/shipment/ShipmentStatuses";
import {
  canInvoice,
  canInvoicePartner,
  downloadInvoice as downloadInvoicePdf,
  printInvoice as printInvoicePdf,
  type InvoiceVariant,
} from "@contexts/sales/ui/invoices/invoiceActions";
import {
  availableLabelOptions,
  downloadLabel as downloadLabelPdf,
  printLabel as printLabelPdf,
  type LabelSource,
} from "@contexts/shipping/ui/labels/labelOptions";
import { CancelShipmentDialog } from "../CancelShipmentDialog";
import {
  DisabledReason,
  LABEL_PENDING_REASON,
  SALE_PROCESSED_REASON,
} from "../DisabledReason";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@contexts/shared/shadcn";
import { Ban, ChevronDown, DollarSign, Download, FileText, Info, Loader2, Mail, Package, Pencil, Printer, Route, Store, Tag, Trash2, TriangleAlert, Users } from "lucide-react";
import boxIsometricSvg from "@/assets/box-isometric.svg";
import { Fragment, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { useBoxes } from "@contexts/inventory/infrastructure/hooks/boxes/useBoxes";
import { useAuth } from "@contexts/iam/infrastructure/hooks/auth/useAuth";
import { orderPolicies } from "@contexts/shared/domain/policies/order.policy";
import { shippingPolicies } from "@contexts/shared/domain/policies/shipping.policy";
import { formatCustomerNumber } from "@contexts/shared/domain/formatCustomerNumber";
import { PageLoader } from "@contexts/shared/ui/components/PageLoader";
import { OrderShipmentSection } from "./OrderShipmentSection";
import { OrderFinancialSection } from "./OrderFinancialSection";
import { partnerSaleBilled } from "@contexts/sales/domain/schemas/value-objects/OrderFinancials";
import {
  PAYMENT_STATUS_SURFACE,
  resolveLedgerStatus,
} from "@contexts/shared/domain/schemas/PaymentStatus";
import { PartnerSaleSection } from "./PartnerSaleSection";
import { ShipmentEventDialog } from "@contexts/shipping/ui/components/shipment/ShipmentEventDialog";
import { ShipmentIncidentDialog } from "@contexts/shipping/ui/components/shipment/ShipmentIncidentDialog";
import { ShipmentLabelActions } from "@contexts/shipping/ui/components/shipment/ShipmentLabelActions";
import { OrderStatusTimeline } from "./OrderStatusTimeline";
import { CarrierLogo } from "@contexts/shared/ui/components/CarrierLogo";
import { useMedia } from "@contexts/shared/infrastructure/hooks/media/useMedia";

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="col-span-2 min-w-0 text-sm break-words">{value}</span>
    </div>
  );
}

function formatMoney(money: { amount: number; currency: string }) {
  return `$${money.amount.toFixed(2)} ${money.currency}`;
}

// Mirrors the backend's Dimensions.calculateVolumetricWeight: dimensions are
// normalized to cm (×2.54 when in inches) and divided by 5000, so the result
// is always in kg regardless of the package's mass-weight unit.
function volumetricWeightKg(dimensions: {
  length: number;
  width: number;
  height: number;
  unit: string;
}) {
  const m = dimensions.unit === "in" ? 2.54 : 1;
  return (dimensions.length * m * (dimensions.width * m) * (dimensions.height * m)) / 5000;
}

interface OrderDetailDialogProps {
  order: OrderListView | null;
  open: boolean;
  onClose: () => void;
  onCancelShipment?: (shipmentId: string) => void;
  isCancelling?: boolean;
  sendingInvoiceOrderId?: string | null;
  onSendInvoiceEmail?: (order: OrderListView) => void;
  /** Abre la confirmación de borrado. Sin él no se ofrece eliminar: el detalle
   * también se abre desde rutas y consolidados, donde borrar no corresponde. */
  onDelete?: (order: OrderListView) => void;
  isDeleting?: boolean;
  /** Pestaña con la que abre cada vez (p. ej. "historial" para ir directo a
   * la línea de tiempo). */
  defaultTab?: string;
}

export const OrderDetailDialog = ({
  order,
  open,
  onClose,
  onCancelShipment,
  isCancelling,
  sendingInvoiceOrderId,
  onSendInvoiceEmail,
  onDelete,
  isDeleting,
  defaultTab = "resumen",
}: OrderDetailDialogProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isDownloadingLabel, setIsDownloadingLabel] = useState(false);
  const [isDownloadingInvoice, setIsDownloadingInvoice] = useState(false);
  const [cancelShipmentOpen, setCancelShipmentOpen] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(defaultTab);
  const { boxes } = useBoxes({ enabled: open });
  const { data: signatureData, isLoading: isLoadingSignature } = useMedia(order?.customerSignature);

  // Cada apertura arranca en `defaultTab`, no en la última pestaña vista —
  // se ajusta en render al detectar el cambio de `open`, sin efecto.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setActiveTab(defaultTab);
  }

  useEffect(() => {
    if (!open && pendingRoute) {
      navigate(pendingRoute);
      setPendingRoute(null);
    }
  }, [open, pendingRoute, navigate]);

  if (!order) return null;

  const { shipment, origin, destination, financials, references } = order;
  const isEditable =
    order.status !== "COMPLETED" && order.status !== "CANCELLED";
  const isCompleted = order.status === "COMPLETED";
  // Con la guía en creación no se entra a completar la venta (ver
  // EditOrderPage) ni se cancela el envío (el back también lo rechaza:
  // Shipment.isCreatingLabel).
  const labelPending =
    !!shipment && labelCreationOf(shipment) === "pending";
  // El formulario del agente ya no se abre cuando HQ eligió la paquetería: el
  // back rechaza cambiar los datos de la guía (ver OrderActionsMenu).
  const partnerEditBlockReason = labelPending
    ? LABEL_PENDING_REASON
    : shipment && !isBeforeSale(shipment.status)
      ? SALE_PROCESSED_REASON
      : null;
  // Los números con los que la gente nombra la orden. Vacío cuando no tiene
  // ninguno todavía, y ahí el título cae al uuid.
  const referenceLabel = [
    references.orderNumber,
    references.partnerOrderNumber,
  ]
    .filter(Boolean)
    .map((n) => `#${n}`)
    .join(" · ");

  // La misma fuente que la barra de la tabla, para que el encabezado no cuente
  // otra historia: de acá salen la etiqueta, el tono y el "qué falta".
  const progress = orderProgress(order);
  const progressHint = progress.hint;

  // Origin actually sent to the carrier, mirroring the backend's resolveOrigin:
  // packages always ship from the JBG warehouse stamped on the shipment
  // (HQ default when none was stored).
  const shippingOrigin = shipment?.warehouseAddress ?? null;
  const canPrintInvoice = canInvoice(order);
  const canPrintPartnerInvoice = canInvoicePartner(order);

  const canEditPartner = user ? orderPolicies.editPartner(user) : false;
  const canEditHQ = user ? orderPolicies.editHQ(user) : false;
  const canViewFinancials = user ? orderPolicies.viewFinancials(user) : false;
  // Grupos de datos: solo deciden qué se pinta, la API manda todo.
  const canViewCustomer = user ? orderPolicies.viewCustomerData(user) : false;
  const canViewShipping = user ? orderPolicies.viewShippingData(user) : false;
  const canViewCreator = user ? orderPolicies.viewCreator(user) : false;
  const canViewReferences = user ? orderPolicies.viewReferences(user) : false;
  const userCanEdit = order.type === "PARTNER" ? (canEditPartner || canEditHQ) : canEditHQ;
  const userCanCancelShipment = user ? shippingPolicies.cancel(user) : false;
  // Solo en una orden cancelada, igual que en el menú de la tabla.
  const userCanDelete =
    !!user &&
    order.status === "CANCELLED" &&
    (order.type === "PARTNER"
      ? orderPolicies.deletePartner(user)
      : orderPolicies.deleteHQ(user));
  // Sin el permiso el back rechaza la descarga: no se ofrecen etiquetas.
  const labelOptions =
    user && shippingPolicies.viewLabel(user) && shipment
      ? availableLabelOptions(shipment, order, user.store.type)
      : [];

  const downloadInvoice = async (variant: InvoiceVariant = "jbg") => {
    setIsDownloadingInvoice(true);
    try {
      await downloadInvoicePdf(order, variant);
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  const downloadLabel = async (source: LabelSource) => {
    if (!shipment) return;
    setIsDownloadingLabel(true);
    try {
      const suffix = source.kind === "render" ? source.variant : "transportista";
      await downloadLabelPdf(
        shipment,
        source,
        `etiqueta-${order.id}-${suffix}.pdf`,
      );
    } finally {
      setIsDownloadingLabel(false);
    }
  };

  const printInvoice = async (variant: InvoiceVariant = "jbg") => {
    setIsDownloadingInvoice(true);
    try {
      await printInvoicePdf(order, variant);
    } finally {
      setIsDownloadingInvoice(false);
    }
  };

  const printLabel = async (source: LabelSource) => {
    if (!shipment) return;
    setIsDownloadingLabel(true);
    try {
      await printLabelPdf(shipment, source);
    } finally {
      setIsDownloadingLabel(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="flex! flex-col gap-0! p-0! sm:max-w-3xl max-h-[90vh] overflow-hidden">
        {pendingRoute ? (
          <div className="p-6">
            <PageLoader text="Redirigiendo..." />
          </div>
        ) : (
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex min-h-0 flex-1 flex-col gap-0!"
        >
        {/* Header box - static */}
        <div className="shrink-0 border-b px-4 pt-8 pb-2 sm:px-6">
        <DialogHeader className="flex-row items-start gap-3 space-y-0">
          {canViewShipping && shipment?.provider && (
            <CarrierLogo
              name={shipment.provider.providerName}
              className="size-10 shrink-0 rounded object-contain mt-0.5"
            />
          )}
          <div className="min-w-0 flex-1">
          <DialogTitle className="break-words">
            Orden{" "}
            {canViewReferences && referenceLabel ? (
              referenceLabel
            ) : (
              // Sin número de referencia queda el uuid, y con el peso del título
              // grita un dato que nadie lee de memoria. Atenuado: está para
              // copiarlo, no para identificar la orden de un vistazo.
              <span className="text-sm font-normal text-muted-foreground">
                {order.id}
              </span>
            )}
          </DialogTitle>
          <DialogDescription className="text-sm flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span>
              {canViewCreator && (
                <>
                  Tienda <span className="font-semibold text-foreground">{order.store.name}</span>
                  {" · "}
                </>
              )}
              {new Date(order.createdAt).toLocaleString("es-MX", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* Dice lo mismo que la fila de la tabla, palabra por
                      palabra: sale del mismo `orderProgress`. La etapa es
                      dónde está; el detalle, qué falta. */}
                  <span
                    className={cn(
                      "inline-flex flex-wrap items-center gap-1.5 font-medium cursor-default",
                      TONE_TEXT[progress.tone],
                    )}
                  >
                    {/* Sin `animate-ping`: latía sobre un estado estable y era
                        el único elemento animado compitiendo con todo. */}
                    <span
                      className={cn(
                        "flex size-2.5 rounded-full",
                        TONE_FILL[progress.tone],
                      )}
                    />
                    {progress.label}
                    {progress.detail && (
                      <span className="font-normal text-muted-foreground">
                        · {progress.detail}
                      </span>
                    )}
                    {progress.incident && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px]",
                          TONE_OUTLINE.stopped,
                        )}
                      >
                        <TriangleAlert className="size-3" />
                        {INCIDENT_LABELS[progress.incident.type]}
                      </span>
                    )}
                  </span>
                </TooltipTrigger>
                {progressHint && <TooltipContent>{progressHint}</TooltipContent>}
              </Tooltip>
            </TooltipProvider>
          </DialogDescription>
          </div>
        </DialogHeader>

          <TabsList
            variant="line"
            className="mt-4 w-full justify-start overflow-x-auto"
          >
            <TabsTrigger value="resumen" className="flex-none">Resumen</TabsTrigger>
            <TabsTrigger value="historial" className="flex-none">Historial</TabsTrigger>
            {canViewCustomer && (
              <TabsTrigger value="clientes" className="flex-none">Clientes</TabsTrigger>
            )}
            {canViewCustomer && (
              <TabsTrigger value="ruta" className="flex-none">Ruta</TabsTrigger>
            )}
            <TabsTrigger value="paquete" className="flex-none">Paquete</TabsTrigger>
            {isCompleted && shipment && canViewShipping && (
              <TabsTrigger value="envio" className="flex-none">Envío</TabsTrigger>
            )}
            {/* Sin permiso de financieros la pestaña se ve igual: el total
                facturado y el pago son de todos. Lo que esconde —desglose y
                costo del carrier— lo esconde `OrderFinancialSection` adentro. */}
            {isCompleted && shipment && (
              <TabsTrigger value="financiero" className="flex-none">
                Financiero JBG
              </TabsTrigger>
            )}
            {/* La de enfrente: lo que el socio le cobra a su cliente.
                Deliberadamente sin `canViewFinancials` —el agente no lo tiene y
                es su propia plata— y sin `isCompleted && shipment`, porque una
                orden de socio nace en PENDING_HQ_PROCESS y sin envío: con esa
                condición la pestaña estaría escondida justo cuando se usa. */}
            {order.type === "PARTNER" && (
              <TabsTrigger value="agente" className="flex-none">
                Financiero agente
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        {/* Content box - scrolls vertically and horizontally */}
        <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-6">
          {/* Historial: la línea de tiempo del rastreo, sus eventos y las
              acciones para escribir en ella. Tiene su propia pestaña porque es
              lo más alto del detalle y empujaba el resumen fuera de la vista. */}
          <TabsContent value="historial" className="space-y-4">
            <OrderStatusTimeline
              order={order}
              actions={
                shipment && (
                  <>
                    <ShipmentLabelActions shipment={shipment} />
                    <ShipmentIncidentDialog
                      shipmentId={shipment.id}
                      incident={shipment.incident}
                    />
                    <ShipmentEventDialog
                      shipmentId={shipment.id}
                      reference={
                        references.orderNumber ?? references.partnerOrderNumber
                      }
                      timeline={{
                        stages: orderTimelineStages(order),
                        current: progress.stage,
                        tone: progress.tone,
                      }}
                      viaCarrier={shipment.provider?.type === "THIRD_PARTY"}
                    />
                  </>
                )
              }
            />
          </TabsContent>

          {/* Resumen */}
          <TabsContent value="resumen" className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Ruta */}
              {/* Sin datos del cliente se queda la recolección, pero no lleva a
                  la pestaña Ruta, que no existe para ese usuario. */}
              <div
                role={canViewCustomer ? "button" : undefined}
                tabIndex={canViewCustomer ? 0 : undefined}
                onClick={() => {
                  if (canViewCustomer) setActiveTab("ruta");
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && canViewCustomer) {
                    e.preventDefault();
                    setActiveTab("ruta");
                  }
                }}
                className={cn(
                  "rounded-md border bg-muted/30 p-3 space-y-1",
                  canViewCustomer && "cursor-pointer transition-colors hover:bg-muted/60",
                )}
              >
                {/* Neutra a propósito: el color no decía nada acá —era solo
                    "es otra card"— y gastaba el azul de la marca. La identidad
                    de la sección la da el ícono. */}
                <h4 className="flex items-center gap-1.5 text-sm font-semibold mb-2">
                  <Route className="size-4 text-muted-foreground" />
                  Ruta
                </h4>
                {canViewCustomer && (
                  <>
                    <DetailRow label="Remitente" value={`${origin.name} — ${origin.address.city}, ${origin.address.province}`} />
                    <DetailRow label="Destinatario" value={`${destination.name} — ${destination.address.city}, ${destination.address.province}`} />
                  </>
                )}
                <DetailRow
                  label="Recolección"
                  value={
                    order.emptyBoxDelivery
                      ? "Caja vacía a domicilio (se recolecta)"
                      : order.homePickup
                        ? "Recolección a domicilio (caja del cliente)"
                        : "Entregado en sucursal"
                  }
                />
                {order.emptyBoxDelivery && (
                  <DetailRow
                    label="Caja vacía"
                    value="Se deja a domicilio"
                  />
                )}
              </div>

              {/* Paquete */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveTab("paquete")}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setActiveTab("paquete");
                  }
                }}
                className="rounded-md border bg-muted/30 p-3 space-y-1 cursor-pointer transition-colors hover:bg-muted/60"
              >
                <h4 className="text-sm font-semibold mb-2">Paquete</h4>
                <img src={boxIsometricSvg} alt="Caja" className="w-12 h-auto mb-2" />
                <DetailRow
                  label="Dimensiones"
                  value={`${order.package.dimensions.length}×${order.package.dimensions.width}×${order.package.dimensions.height} ${order.package.dimensions.unit}`}
                />
                <DetailRow
                  label="Peso"
                  value={`${order.package.weight.value} ${order.package.weight.unit}`}
                />
              </div>

              {/* Financiero de JBG: `totalBilled` es lo que JBG cobra por esta
                  orden —al cliente en una HQ, al socio en una de agente—. Sin
                  permiso de financieros se ve igual: el total facturado y el
                  pago no son costos internos. Lo del agente con su cliente es
                  la caja de abajo. */}
              <div
                role={isCompleted && shipment ? "button" : undefined}
                tabIndex={isCompleted && shipment ? 0 : undefined}
                onClick={() => {
                  if (isCompleted && shipment) setActiveTab("financiero");
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && isCompleted && shipment) {
                    e.preventDefault();
                    setActiveTab("financiero");
                  }
                }}
                className={cn(
                  "space-y-1 rounded-md border p-3",
                  // El color lo pone el estado del pago, no el dueño: rojo sin
                  // pagar, ámbar parcial, verde saldado.
                  PAYMENT_STATUS_SURFACE[resolvePaymentStatus(financials)].card,
                  isCompleted && shipment && "cursor-pointer transition-opacity hover:opacity-80",
                )}
              >
                <h4 className={cn(
                  "flex items-center gap-1.5 text-sm font-semibold",
                  PAYMENT_STATUS_SURFACE[resolvePaymentStatus(financials)].accent,
                )}>
                  <DollarSign className="size-4" />
                  Financiero JBG
                </h4>
                <p className="mb-2 text-xs text-muted-foreground">
                  Lo que JBG cobra por esta orden y lo que ya se le pagó.
                  {order.type === "PARTNER"
                    ? " Es la deuda del agente con JBG."
                    : ""}
                </p>
                {/* totalBilled ya trae el descuento restado; el desglose
                    completo vive en el tab Financiero */}
                <DetailRow
                  label="Total"
                  value={financials.totalBilled ? formatMoney(financials.totalBilled) : "—"}
                />
                {(() => {
                  const balance = resolveBilledBalance(financials);
                  const total = financials.totalBilled;
                  if (!balance || !total || balance.paid <= 0) return null;
                  return (
                    <>
                      <DetailRow
                        label="Pagado"
                        value={`-${formatMoney({ amount: balance.paid, currency: total.currency })}`}
                      />
                      {balance.pending > 0 && !financials.isPaid && (
                        <DetailRow
                          label="Restante"
                          value={formatMoney({
                            amount: balance.pending,
                            currency: total.currency,
                          })}
                        />
                      )}
                    </>
                  );
                })()}
                <DetailRow
                  label="Estado"
                  value={PAYMENT_STATUS_LABELS[resolvePaymentStatus(financials)]}
                />
                {financials.paymentMethod && (
                  <DetailRow
                    label="Método de pago"
                    value={PAYMENT_METHOD_LABELS[financials.paymentMethod]}
                  />
                )}
                {financials.paymentConcept && (
                  <DetailRow label="Concepto" value={financials.paymentConcept} />
                )}
              </div>

              {/* La caja de enfrente: la otra relación de plata de la orden.
                  Deliberadamente **sin** `canViewFinancials` —el agente no lo
                  tiene y esto es suyo— y sin `isCompleted && shipment`, porque
                  una orden de socio nace sin envío. El color la separa de la de
                  JBG: cielo para el agente, esmeralda para JBG, el mismo código
                  que usan sus pestañas. */}
              {order.type === "PARTNER" && order.financials.partnerSale && (() => {
                const sale = order.financials.partnerSale;
                const billed = partnerSaleBilled(sale);
                const paid = (sale.payments ?? []).reduce(
                  (sum, payment) => sum + payment.amount.amount,
                  0,
                );
                const currency = sale.total.currency;
                // Mismo semáforo que la de JBG, derivado: este libro no guarda
                // `paymentStatus`.
                const surface =
                  PAYMENT_STATUS_SURFACE[resolveLedgerStatus(billed, paid)];

                return (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setActiveTab("agente")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setActiveTab("agente");
                    }
                  }}
                  className={cn(
                    "cursor-pointer space-y-1 rounded-md border p-3 transition-opacity hover:opacity-80",
                    surface.card,
                  )}
                >
                  <h4 className={cn("flex items-center gap-1.5 text-sm font-semibold", surface.accent)}>
                    <Store className="size-4" />
                    Financiero agente
                  </h4>
                  <p className="mb-2 text-xs text-muted-foreground">
                    Lo que el agente le cobra a su propio cliente y lo que ese
                    cliente ya le pagó. No cambia lo que se le debe a JBG.
                  </p>
                  <DetailRow
                    label="Total"
                    value={formatMoney({ amount: billed, currency })}
                  />
                  {paid > 0 && (
                    <DetailRow
                      label="Pagado"
                      value={`-${formatMoney({ amount: paid, currency })}`}
                    />
                  )}
                  <DetailRow
                    label="Estado"
                    value={
                      paid >= billed
                        ? "Saldado"
                        : formatMoney({ amount: billed - paid, currency }) +
                          " pendiente"
                    }
                  />
                </div>
                );
              })()}

              {/* Referencias. Lleva a Envío, que necesita su propio permiso. */}
              {canViewReferences && (() => {
                const toShipment = isCompleted && !!shipment && canViewShipping;
                return (
                  <div
                    role={toShipment ? "button" : undefined}
                    tabIndex={toShipment ? 0 : undefined}
                    onClick={() => {
                      if (toShipment) setActiveTab("envio");
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === "Enter" || e.key === " ") && toShipment) {
                        e.preventDefault();
                        setActiveTab("envio");
                      }
                    }}
                    className={cn(
                      "rounded-md border p-3 space-y-1",
                      toShipment && "cursor-pointer transition-colors hover:bg-muted/50",
                    )}
                  >
                    <h4 className="text-sm font-semibold mb-2">Referencias</h4>
                    <DetailRow label="N° Factura JBG" value={references.orderNumber ?? "—"} />
                    <DetailRow label="N° Factura Agente" value={references.partnerOrderNumber ?? "—"} />
                  </div>
                );
              })()}

              {/* Firma */}
              {order.customerSignature && (
                <div className="rounded-md border p-3 space-y-2 col-span-1 sm:col-span-2">
                  <h4 className="text-sm font-semibold">Evidencia de Cliente</h4>
                  {isLoadingSignature ? (
                    <div className="text-sm text-muted-foreground animate-pulse">Cargando firma...</div>
                  ) : signatureData?.url ? (
                    <div className="bg-white rounded-md flex justify-center py-2 px-4 shadow-sm border border-black/10">
                      <img src={signatureData.url} alt="Firma del cliente" className="h-24 w-auto object-contain" />
                    </div>
                  ) : (
                    <div className="text-sm text-muted-foreground">Firma no disponible</div>
                  )}
                </div>
              )}
            </div>

            {/* Guía rápida */}
            {canViewShipping && shipment?.label && (
              <div className="rounded-md border p-3 space-y-1">
                <h4 className="text-sm font-semibold mb-2">Guía</h4>
                <DetailRow label="N° Guía" value={shipment.label.trackingNumber ?? "—"} />
                {shipment.provider && (
                  <DetailRow label="Proveedor" value={shipment.provider.providerName} />
                )}
              </div>
            )}

          </TabsContent>

          {/* Financiero agente: lo que el socio le cobra a su cliente y lo que
              ese cliente ya le pagó. Es la otra relación de plata de la orden, y
              tiene pestaña propia para no leerse como parte de lo de JBG. */}
          <TabsContent value="agente" className="space-y-3">
            {/* Sin encabezado propio: `PartnerSaleSection` ya trae el suyo con
                la tienda y el cliente, y dos títulos seguidos se leían como un
                error de la pantalla. */}
            {order.financials.partnerSale ? (
              <PartnerSaleSection
                orderId={order.id}
                partnerSale={order.financials.partnerSale}
                storeName={canViewCreator ? order.store.name : undefined}
                clientName={canViewCustomer ? origin.name : undefined}
                canEdit={userCanEdit && acceptsPayments(order)}
              />
            ) : (
              // La pestaña aparece igual y explica el vacío: si desapareciera,
              // no habría cómo saber que a esta orden le falta cargar el cobro.
              <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                Esta orden no tiene registrado un cobro a tu cliente. Se puede
                cargar editando la orden, en el paso de Cobro.
              </p>
            )}
          </TabsContent>

          {/* Clientes */}
          {canViewCustomer && (
          <TabsContent value="clientes" className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <Users className="size-4 text-muted-foreground" />
              Clientes
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Remitente</h4>
                <div className="rounded-md border p-3 space-y-1">
                  <DetailRow label="Nombre" value={origin.name} />
                  {origin.customerNumber != null && (
                    <DetailRow label="No. Cliente" value={formatCustomerNumber(origin.customerNumber)} />
                  )}
                  <DetailRow label="Empresa" value={origin.company || "—"} />
                  <DetailRow label="Teléfono" value={origin.phone} />
                  <DetailRow label="Email" value={origin.email || "—"} />
                  <DetailRow label="Dirección" value={origin.address.address1} />
                  {origin.address.address2 && (
                    <DetailRow label="Dirección 2" value={origin.address.address2} />
                  )}
                  <DetailRow
                    label="Ciudad"
                    value={`${origin.address.city}, ${origin.address.province}`}
                  />
                  <DetailRow label="C.P." value={origin.address.zip} />
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-sm font-semibold">Destinatario</h4>
                <div className="rounded-md border p-3 space-y-1">
                  <DetailRow label="Nombre" value={destination.name} />
                  {destination.customerNumber != null && (
                    <DetailRow label="No. Cliente" value={formatCustomerNumber(destination.customerNumber)} />
                  )}
                  <DetailRow label="Empresa" value={destination.company || "—"} />
                  <DetailRow label="Teléfono" value={destination.phone} />
                  <DetailRow label="Email" value={destination.email || "—"} />
                  <DetailRow label="Dirección" value={destination.address.address1} />
                  {destination.address.address2 && (
                    <DetailRow label="Dirección 2" value={destination.address.address2} />
                  )}
                  <DetailRow
                    label="Ciudad"
                    value={`${destination.address.city}, ${destination.address.province}`}
                  />
                  <DetailRow label="C.P." value={destination.address.zip} />
                </div>
              </div>
            </div>
          </TabsContent>
          )}

          {/* Ruta enviada a la paquetería */}
          {canViewCustomer && (
          <TabsContent value="ruta">
            <div className="space-y-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Route className="size-4 text-muted-foreground" />
                Ruta
              </h3>
              {/* El único azul que queda en la pantalla, y usa el token de la
                  marca en vez de un Tailwind suelto: es información
                  institucional de JBG, no un estado. */}
              <div className="flex items-start gap-2 rounded-md border border-primary/20 bg-primary/5 p-3 text-sm">
                <Info className="size-4 shrink-0 mt-0.5 text-primary" />
                <p>
                  El paquete sale del almacén JBG, no de la dirección del cliente.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">
                    Origen (almacén JBG)
                  </h4>
                  <div className="rounded-md border p-3 space-y-1">
                    {shippingOrigin ? (
                      <>
                        <DetailRow label="Nombre" value={shippingOrigin.name} />
                        <DetailRow label="Empresa" value={shippingOrigin.company || "—"} />
                        <DetailRow label="Teléfono" value={shippingOrigin.phone} />
                        <DetailRow label="Dirección" value={shippingOrigin.address.address1} />
                        {shippingOrigin.address.address2 && (
                          <DetailRow label="Dirección 2" value={shippingOrigin.address.address2} />
                        )}
                        <DetailRow
                          label="Ciudad"
                          value={`${shippingOrigin.address.city}, ${shippingOrigin.address.province}`}
                        />
                        <DetailRow label="C.P." value={shippingOrigin.address.zip} />
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Salió de la dirección por defecto de JBG (configuración de HQ).
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Destino</h4>
                  <div className="rounded-md border p-3 space-y-1">
                    <DetailRow label="Nombre" value={destination.name} />
                    <DetailRow label="Empresa" value={destination.company || "—"} />
                    <DetailRow label="Teléfono" value={destination.phone} />
                    <DetailRow label="Dirección" value={destination.address.address1} />
                    {destination.address.address2 && (
                      <DetailRow label="Dirección 2" value={destination.address.address2} />
                    )}
                    <DetailRow
                      label="Ciudad"
                      value={`${destination.address.city}, ${destination.address.province}`}
                    />
                    <DetailRow label="C.P." value={destination.address.zip} />
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
          )}

          {/* Paquete */}
          <TabsContent value="paquete">
            <div className="space-y-2">
              <div className="flex flex-col items-center justify-center gap-2 rounded-lg border bg-muted/30 py-6">
                <img src={boxIsometricSvg} alt="Caja" className="w-32 h-auto" />
                <p className="text-sm text-muted-foreground">
                  {boxes.find((b) => b.id === order.package.boxId)?.name ?? "Caja"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {order.package.dimensions.length} × {order.package.dimensions.width} × {order.package.dimensions.height} {order.package.dimensions.unit}
                </p>
              </div>
              <h4 className="text-sm font-semibold">Detalle del paquete</h4>
              <div className="rounded-md border p-3 space-y-1">
                <DetailRow label="Caja" value={boxes.find(b => b.id === order.package.boxId)?.name ?? order.package.boxId} />
                <DetailRow
                  label="Dimensiones"
                  value={`${order.package.dimensions.length}×${order.package.dimensions.width}×${order.package.dimensions.height} ${order.package.dimensions.unit}`}
                />
                <DetailRow
                  label="Peso"
                  value={`${order.package.weight.value} ${order.package.weight.unit}`}
                />
                <DetailRow
                  label="Peso volumétrico"
                  value={`${volumetricWeightKg(order.package.dimensions).toFixed(2)} kg`}
                />
                <DetailRow
                  label="Propiedad"
                  value={
                    order.package.ownership === "STORE"
                      ? "Caja de la tienda"
                      : "Caja traída por el cliente"
                  }
                />
              </div>
              {order.package.photos.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">Fotos</h4>
                  <div className="grid grid-cols-4 gap-2">
                    {order.package.photos.map((src, i) => (
                      <a
                        key={i}
                        href={src}
                        target="_blank"
                        rel="noreferrer"
                        className="aspect-square rounded-md overflow-hidden border"
                      >
                        <img
                          src={src}
                          alt={`Foto ${i + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Envío */}
          {isCompleted && shipment && canViewShipping && (
            <TabsContent value="envio">
              <OrderShipmentSection shipment={shipment} />
            </TabsContent>
          )}

          {/* Financiero: la plata de JBG. Misma condición que el disparador; los
              costos internos los filtra `OrderFinancialSection`. */}
          {isCompleted && shipment && (
            <TabsContent value="financiero" className="space-y-3">
              <div className="space-y-0.5">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <DollarSign className="size-4 text-muted-foreground" />
                  Financiero de la orden — JBG
                </h3>
                <p className="text-xs text-muted-foreground">
                  Lo que JBG cobra por esta orden y lo que le cuesta. Lo que el
                  agente le cobra a su cliente está en Financiero agente.
                </p>
              </div>
              <OrderFinancialSection
                rate={shipment.rate}
                financials={financials}
                canViewFinancials={canViewFinancials}
              />
            </TabsContent>
          )}
        </div>

        <DialogFooter className="shrink-0 border-t p-4 sm:p-6">
          {labelOptions.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloadingLabel}
                  className="w-full sm:w-auto"
                >
                  <Tag className="mr-1.5 size-4" />
                  Etiqueta
                  <ChevronDown className="ml-1 size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {labelOptions.map((option, index) => (
                  <Fragment key={option.id}>
                    {index > 0 && <DropdownMenuSeparator />}
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      {option.title}
                    </DropdownMenuLabel>
                    <DropdownMenuItem
                      className={option.className}
                      onClick={() => downloadLabel(option.source)}
                    >
                      <Download className="size-4" />
                      Descargar
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className={option.className}
                      onClick={() => printLabel(option.source)}
                    >
                      <Printer className="size-4" />
                      Imprimir
                    </DropdownMenuItem>
                  </Fragment>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Basta con que exista **alguna** de las dos. Antes el botón entero
              colgaba de `canInvoice`, que exige el número de JBG: en una orden
              de socio recién creada eso todavía no existe, así que la factura
              del agente quedaba escondida junto con el menú. */}
          {(canPrintInvoice || canPrintPartnerInvoice) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isDownloadingInvoice}
                  className="w-full sm:w-auto"
                >
                  <FileText className="mr-1.5 size-4" />
                  Factura
                  <ChevronDown className="ml-1 size-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                {/* Primero la del agente: es la que él le entrega a su cliente,
                    y en una orden de socio suele ser la única disponible. */}
                {canPrintPartnerInvoice && (
                  <>
                    <DropdownMenuItem onClick={() => downloadInvoice("partner")}>
                      <Download className="size-4" />
                      Descargar factura de agente
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => printInvoice("partner")}>
                      <Printer className="size-4" />
                      Imprimir factura de agente
                    </DropdownMenuItem>
                  </>
                )}
                {canPrintInvoice && canPrintPartnerInvoice && (
                  <DropdownMenuSeparator />
                )}
                {canPrintInvoice && (
                  <>
                    <DropdownMenuItem onClick={() => downloadInvoice("jbg")}>
                      <Download className="size-4" />
                      Descargar factura de JBG
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => printInvoice("jbg")}>
                      <Printer className="size-4" />
                      Imprimir factura de JBG
                    </DropdownMenuItem>
                  </>
                )}
                {canPrintInvoice && userCanEdit && origin.email && onSendInvoiceEmail && (
                  <DropdownMenuItem
                    disabled={sendingInvoiceOrderId === order.id}
                    onClick={() => onSendInvoiceEmail(order)}
                  >
                    {sendingInvoiceOrderId === order.id ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Mail className="size-4" />
                    )}
                    {sendingInvoiceOrderId === order.id
                      ? "Enviando..."
                      : "Enviar por correo"}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {/* Lo que ya terminó —entregado, devuelto o cancelado— no se cancela:
              el back también lo rechaza (Shipment.assertCancellable). */}
          {shipment &&
            !FINISHED_SHIPMENT_STATUSES.includes(shipment.status) &&
            order.status !== "CANCELLED" &&
            userCanCancelShipment && (
            <DisabledReason
              reason={labelPending ? LABEL_PENDING_REASON : null}
              className="inline-flex w-full sm:w-auto"
            >
              <Button
                variant="outline"
                onClick={() => setCancelShipmentOpen(true)}
                disabled={isCancelling || labelPending}
                className="w-full sm:w-auto"
              >
                <Ban className="size-4" />
                {isCancelling ? "Cancelando..." : "Cancelar envío"}
              </Button>
            </DisabledReason>
          )}
          {shipment && (
            <CancelShipmentDialog
              open={cancelShipmentOpen}
              onClose={() => setCancelShipmentOpen(false)}
              onConfirm={() => {
                setCancelShipmentOpen(false);
                onCancelShipment?.(shipment.id);
              }}
              isLoading={isCancelling}
            />
          )}
          {userCanDelete && onDelete && (
            <Button
              variant="destructive"
              onClick={() => onDelete(order)}
              disabled={isDeleting}
              className="w-full sm:w-auto"
            >
              <Trash2 className="size-4" />
              Eliminar
            </Button>
          )}
          {userCanEdit && (
            order.type === "PARTNER" ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button disabled={!isEditable} className="w-full sm:w-auto">
                    <Pencil className="size-4" />
                    Editar
                    <ChevronDown className="size-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {canEditPartner && (
                    <DisabledReason
                      reason={partnerEditBlockReason}
                      className="block"
                    >
                      <DropdownMenuItem
                        disabled={!!partnerEditBlockReason}
                        onClick={() => {
                          setPendingRoute(`/orders/${order.id}/edit`);
                          onClose();
                        }}
                      >
                        <Pencil className="size-4" />
                        Editar orden
                      </DropdownMenuItem>
                    </DisabledReason>
                  )}
                  {canEditHQ && (
                    <DisabledReason
                      reason={labelPending ? LABEL_PENDING_REASON : null}
                      className="block"
                    >
                      <DropdownMenuItem
                        disabled={labelPending}
                        onClick={() => {
                          setPendingRoute(`/orders/${order.id}/edit?mode=complete`);
                          onClose();
                        }}
                      >
                        <Package className="size-4" />
                        Completar venta
                      </DropdownMenuItem>
                    </DisabledReason>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <DisabledReason
                reason={isEditable && labelPending ? LABEL_PENDING_REASON : null}
                className="inline-flex w-full sm:w-auto"
              >
                <Button
                  disabled={!isEditable || labelPending}
                  onClick={() => {
                    setPendingRoute(`/orders/${order.id}/edit`);
                    onClose();
                  }}
                  className="w-full sm:w-auto"
                >
                  <Pencil className="size-4" />
                  Editar
                </Button>
              </DisabledReason>
            )
          )}
        </DialogFooter>
        </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};
