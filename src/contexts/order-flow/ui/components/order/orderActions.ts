import type { UserListViewPrimitives } from "@contexts/iam/domain/schemas/user/User";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import {
  canInvoice,
  canInvoicePartner,
  type InvoiceVariant,
} from "@contexts/sales/ui/invoices/invoiceActions";
import { orderPolicies } from "@contexts/shared/domain/policies/order.policy";
import { shippingPolicies } from "@contexts/shared/domain/policies/shipping.policy";
import {
  isBeforeSale,
  labelCreationOf,
} from "@contexts/shipping/domain/schemas/shipment/ShipmentStatuses";
import {
  availableLabelOptions,
  type LabelOption,
  type LabelSource,
} from "@contexts/shipping/ui/labels/labelOptions";
import {
  Mail,
  Package,
  Pencil,
  Printer,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { LABEL_PENDING_REASON, SALE_PROCESSED_REASON } from "./DisabledReason";

/**
 * Las acciones de una orden, calculadas una sola vez.
 *
 * El menú `⋯` de la tabla y la hoja de acciones del celular dibujan esta misma
 * lista: si cada uno decidiera por su lado qué ofrecer, tarde o temprano uno
 * tendría una opción que el otro no. Aquí no hay React; quien la dibuja decide
 * cómo (renglón de menú o botón grande) y nada más.
 */

/** Con la guía en creación no se entra a editar ni a completar la venta (ver
 * EditOrderPage). */
const isLabelPending = (order: OrderListView): boolean =>
  !!order.shipment && labelCreationOf(order.shipment) === "pending";

/**
 * Por qué no se puede editar la orden, o `null` si se puede.
 *
 * "Editar orden" de una HQ es completar la venta; la del agente, su formulario,
 * que ya no se abre cuando HQ eligió la paquetería: el back rechaza cambiar los
 * datos de la guía.
 */
export const orderEditBlockReason = (order: OrderListView): string | null => {
  if (isLabelPending(order)) return LABEL_PENDING_REASON;
  const saleProcessed =
    order.type === "PARTNER" &&
    !!order.shipment &&
    !isBeforeSale(order.shipment.status);
  return saleProcessed ? SALE_PROCESSED_REASON : null;
};

/** Los números con los que la gente nombra la orden. Vacío cuando todavía no
 * tiene ninguno; cada pantalla decide qué mostrar entonces. */
export const orderReferenceLabel = (
  references: OrderListView["references"],
): string =>
  [references.orderNumber, references.partnerOrderNumber]
    .filter(Boolean)
    .map((n) => `#${n}`)
    .join(" · ");

/**
 * Quién puede mandar la factura por correo. En una orden de agente basta con
 * poder editar las de agente o las de HQ; en una HQ, las de HQ.
 */
export const canSendInvoiceEmail = (
  order: OrderListView,
  user: UserListViewPrimitives,
): boolean => {
  const canEditOrder =
    order.type === "PARTNER"
      ? orderPolicies.editPartner(user) || orderPolicies.editHQ(user)
      : orderPolicies.editHQ(user);
  return canInvoice(order) && !!order.origin.email && canEditOrder;
};

/** Las etiquetas que este usuario puede imprimir de la orden. Sin el permiso
 * el back rechaza la descarga, así que no se ofrece ninguna. */
export const orderLabelOptions = (
  order: OrderListView,
  user: UserListViewPrimitives,
): LabelOption[] =>
  shippingPolicies.viewLabel(user) && order.shipment
    ? availableLabelOptions(order.shipment, order, user.store.type)
    : [];

export type OrderActionGroup = "edit" | "documents" | "danger";

export interface OrderAction {
  id: string;
  group: OrderActionGroup;
  label: string;
  icon: LucideIcon;
  /** Acento para el renglón del menú, con su resaltado `focus:`. */
  menuClassName?: string;
  /** El mismo acento para un botón táctil, sin `focus:`. */
  sheetClassName?: string;
  disabled: boolean;
  /** Por qué está desactivada, para decirlo en vez de dejarla gris. */
  disabledReason: string | null;
  loading: boolean;
  /** Si al tocarla se cierra la hoja: lo que navega o abre otro diálogo de la
   * página sí; imprimir no, para ver el progreso y poder imprimir otra cosa. */
  closesSheet: boolean;
  onSelect: () => void;
}

export interface OrderActionHandlers {
  onEdit: (order: OrderListView) => void;
  onCompleteSale: (order: OrderListView) => void;
  onPrintLabel: (order: OrderListView, source: LabelSource) => void;
  onPrintInvoice: (order: OrderListView, variant: InvoiceVariant) => void;
  onSendInvoiceEmail: (order: OrderListView) => void;
  onDelete: (order: OrderListView) => void;
}

export interface OrderActionLoading {
  downloadingLabel: string | null;
  downloadingInvoice: string | null;
  sendingInvoiceOrderId: string | null;
}

export interface BuildOrderActionsInput {
  order: OrderListView;
  labelOptions: LabelOption[];
  /** Editar esta orden según su tipo (agente o HQ). */
  canEdit: boolean;
  canEditHQ: boolean;
  canDelete: boolean;
  canSendEmail: boolean;
  loading: OrderActionLoading;
  handlers: OrderActionHandlers;
}

export const buildOrderActions = ({
  order,
  labelOptions,
  canEdit,
  canEditHQ,
  canDelete,
  canSendEmail,
  loading,
  handlers,
}: BuildOrderActionsInput): OrderAction[] => {
  const actions: OrderAction[] = [];
  const isOpen = order.status !== "COMPLETED" && order.status !== "CANCELLED";
  const labelPending = isLabelPending(order);

  if (canEdit && isOpen) {
    const reason = orderEditBlockReason(order);
    actions.push({
      id: "edit",
      group: "edit",
      label: "Editar orden",
      icon: Pencil,
      menuClassName:
        "bg-blue-50 text-blue-700 focus:bg-blue-100 focus:text-blue-800 dark:bg-blue-950/30 dark:text-blue-400 dark:focus:bg-blue-950/50",
      sheetClassName:
        "bg-blue-50 text-blue-700 active:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-400 dark:active:bg-blue-950/50",
      disabled: !!reason,
      disabledReason: reason,
      loading: false,
      closesSheet: true,
      onSelect: () => handlers.onEdit(order),
    });
  }

  if (order.type === "PARTNER" && canEditHQ && isOpen) {
    const reason = labelPending ? LABEL_PENDING_REASON : null;
    actions.push({
      id: "complete-sale",
      group: "edit",
      label: "Completar venta",
      icon: Package,
      menuClassName:
        "bg-green-50 text-green-700 focus:bg-green-100 focus:text-green-800 dark:bg-green-950/30 dark:text-green-400 dark:focus:bg-green-950/50",
      sheetClassName:
        "bg-green-50 text-green-700 active:bg-green-100 dark:bg-green-950/30 dark:text-green-400 dark:active:bg-green-950/50",
      disabled: !!reason,
      disabledReason: reason,
      loading: false,
      closesSheet: true,
      onSelect: () => handlers.onCompleteSale(order),
    });
  }

  const printingLabel = loading.downloadingLabel === order.id;
  for (const option of labelOptions) {
    actions.push({
      id: `label-${option.id}`,
      group: "documents",
      label: `Imprimir ${option.title}`,
      icon: Printer,
      menuClassName: option.className,
      sheetClassName: option.sheetClassName,
      disabled: printingLabel,
      disabledReason: null,
      loading: printingLabel,
      closesSheet: false,
      onSelect: () => handlers.onPrintLabel(order, option.source),
    });
  }

  const printingInvoice = loading.downloadingInvoice === order.id;
  // La del agente no depende de que JBG haya procesado la orden: es la que él
  // le entrega a su cliente el mismo día.
  if (canInvoicePartner(order)) {
    actions.push({
      id: "invoice-partner",
      group: "documents",
      label: "Imprimir factura de agente",
      icon: Printer,
      disabled: printingInvoice,
      disabledReason: null,
      loading: printingInvoice,
      closesSheet: false,
      onSelect: () => handlers.onPrintInvoice(order, "partner"),
    });
  }

  if (canInvoice(order)) {
    actions.push({
      id: "invoice",
      group: "documents",
      label: "Imprimir factura",
      icon: Printer,
      disabled: printingInvoice,
      disabledReason: null,
      loading: printingInvoice,
      closesSheet: false,
      onSelect: () => handlers.onPrintInvoice(order, "jbg"),
    });
  }

  if (canSendEmail) {
    const sending = loading.sendingInvoiceOrderId === order.id;
    actions.push({
      id: "invoice-email",
      group: "documents",
      label: sending ? "Enviando factura..." : "Enviar factura por correo",
      icon: Mail,
      disabled: sending,
      disabledReason: null,
      loading: sending,
      closesSheet: true,
      onSelect: () => handlers.onSendInvoiceEmail(order),
    });
  }

  // Abre la confirmación; el borrado en sí lo decide el back, que lo rechaza si
  // la orden está en un consolidado o su guía se está creando.
  if (canDelete) {
    actions.push({
      id: "delete",
      group: "danger",
      label: "Eliminar orden",
      icon: Trash2,
      menuClassName:
        "bg-red-50 text-red-700 focus:bg-red-100 focus:text-red-800 dark:bg-red-950/30 dark:text-red-400 dark:focus:bg-red-950/50",
      sheetClassName:
        "bg-red-50 text-red-700 active:bg-red-100 dark:bg-red-950/30 dark:text-red-400 dark:active:bg-red-950/50",
      disabled: false,
      disabledReason: null,
      loading: false,
      closesSheet: true,
      onSelect: () => handlers.onDelete(order),
    });
  }

  return actions;
};

/** La lista partida por grupo, en orden, sin grupos vacíos: así quien la
 * dibuja pone un separador entre grupos y nunca uno suelto. */
export const groupOrderActions = (actions: OrderAction[]): OrderAction[][] =>
  (["edit", "documents", "danger"] as const)
    .map((group) => actions.filter((action) => action.group === group))
    .filter((group) => group.length > 0);
