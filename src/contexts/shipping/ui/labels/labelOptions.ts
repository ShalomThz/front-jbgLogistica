import type { StoreType } from "@contexts/iam/domain/schemas/store/Store";
import type { OrderType } from "@contexts/sales/domain/schemas/order/Order";
import type { LabelVariant } from "@contexts/shipping/domain/schemas/value-objects/LabelVariant";
import type { ShipmentPrimitives } from "@contexts/shipping/domain/schemas/shipment/Shipment";
import { shipmentRepository } from "@contexts/shipping/infrastructure/services/shipments/shipmentRepository";
import { parseApiError } from "@contexts/shared/infrastructure/http/errors";
import { toast } from "sonner";

/**
 * How a label option produces its PDF:
 * - `render`: generated on demand by our backend (`GET /shipment/:id/label`),
 *   one per {@link LabelVariant}. These are the internal JBG labels.
 * - `carrier`: the provider's own label, already stored on `label.documentUrl`.
 */
export type LabelSource =
  | { kind: "render"; variant: LabelVariant }
  | { kind: "carrier" };

/**
 * Family a label option belongs to. Used to render grouped quick-access
 * controls (e.g. the agente printer button that expands to every agente
 * variant) without branching on individual variants at the call site.
 */
export type LabelGroup = "cargo" | "agente" | "carrier" | "anticipo";

/** The slice of the order a label option needs to decide availability. */
export interface LabelOrderContext {
  type: OrderType;
  emptyBoxDelivery: boolean;
  homePickup: boolean;
}

export interface LabelOption {
  id: string;
  title: string;
  source: LabelSource;
  group: LabelGroup;
  /** Accent classes for the dropdown/menu item (with its `focus:` highlight). */
  className: string;
  /** The same accent for a plain touch button: no `focus:` highlight, which on
   * a phone keeps the tapped button painted while the actions sheet stays open. */
  sheetClassName: string;
  /** Whether this option can be produced for the given shipment. */
  isAvailable: (shipment: ShipmentPrimitives, order: LabelOrderContext) => boolean;
}

const hasCarrierDocument = (shipment: ShipmentPrimitives): boolean =>
  Boolean(
    shipment.label?.documentUrl && !shipment.label.documentUrl.startsWith("/"),
  );

/** Internal guía variants render once the shipment has a generated label. */
const hasInternalLabel = (shipment: ShipmentPrimitives): boolean =>
  shipment.label !== null;

/** The agent's label (variant `anticipo`): every partner order —empty box,
 * home pickup or agency— plus HQ home-visit orders. Printable at any status:
 * it doesn't need a guía. */
const hasAgentLabel = (
  _shipment: ShipmentPrimitives,
  order: LabelOrderContext,
): boolean =>
  order.type === "PARTNER" || order.emptyBoxDelivery || order.homePickup;

/**
 * Single source of truth for every downloadable/printable label. To expose a
 * new internal label everywhere it's consumed, add its {@link LabelVariant} in
 * both repos and append one entry here — the menus and handlers pick it up
 * automatically.
 */
export const LABEL_OPTIONS: LabelOption[] = [
  {
    id: "cargo",
    title: "JBG Cargo",
    source: { kind: "render", variant: "cargo" },
    group: "cargo",
    className:
      "bg-blue-50 text-blue-700 focus:bg-blue-100 focus:text-blue-800 dark:bg-blue-950/30 dark:text-blue-400 dark:focus:bg-blue-950/50",
    sheetClassName:
      "bg-blue-50 text-blue-700 active:bg-blue-100 dark:bg-blue-950/30 dark:text-blue-400 dark:active:bg-blue-950/50",
    isAvailable: hasInternalLabel,
  },
  {
    id: "agente",
    title: "JBG Agente",
    source: { kind: "render", variant: "agente" },
    group: "agente",
    className:
      "bg-orange-50 text-orange-700 focus:bg-orange-100 focus:text-orange-800 dark:bg-orange-950/30 dark:text-orange-400 dark:focus:bg-orange-950/50",
    sheetClassName:
      "bg-orange-50 text-orange-700 active:bg-orange-100 dark:bg-orange-950/30 dark:text-orange-400 dark:active:bg-orange-950/50",
    isAvailable: hasInternalLabel,
  },
  {
    id: "agente-cliente",
    title: "JBG Agente Cliente",
    source: { kind: "render", variant: "agente-cliente" },
    group: "agente",
    className:
      "bg-teal-50 text-teal-700 focus:bg-teal-100 focus:text-teal-800 dark:bg-teal-950/30 dark:text-teal-400 dark:focus:bg-teal-950/50",
    sheetClassName:
      "bg-teal-50 text-teal-700 active:bg-teal-100 dark:bg-teal-950/30 dark:text-teal-400 dark:active:bg-teal-950/50",
    isAvailable: hasInternalLabel,
  },
  {
    id: "anticipo",
    title: "Etiqueta del agente",
    source: { kind: "render", variant: "anticipo" },
    group: "anticipo",
    className:
      "bg-amber-50 text-amber-700 focus:bg-amber-100 focus:text-amber-800 dark:bg-amber-950/30 dark:text-amber-400 dark:focus:bg-amber-950/50",
    sheetClassName:
      "bg-amber-50 text-amber-700 active:bg-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:active:bg-amber-950/50",
    isAvailable: hasAgentLabel,
  },
  {
    id: "carrier",
    title: "Guía del transportista",
    source: { kind: "carrier" },
    group: "carrier",
    className:
      "bg-violet-50 text-violet-700 focus:bg-violet-100 focus:text-violet-800 dark:bg-violet-950/30 dark:text-violet-400 dark:focus:bg-violet-950/50",
    sheetClassName:
      "bg-violet-50 text-violet-700 active:bg-violet-100 dark:bg-violet-950/30 dark:text-violet-400 dark:active:bg-violet-950/50",
    isAvailable: hasCarrierDocument,
  },
];

/** El agente (usuario de una tienda PARTNER) solo ve su etiqueta; JBG, todas.
 * Es solo del front: el back todavía no lo valida. */
const isVisibleTo = (option: LabelOption, storeType: StoreType): boolean =>
  storeType !== "PARTNER" || option.group === "anticipo";

/** `storeType`: el tipo de tienda del usuario que mira, no el de la orden. */
export const availableLabelOptions = (
  shipment: ShipmentPrimitives,
  order: LabelOrderContext,
  storeType: StoreType,
): LabelOption[] =>
  LABEL_OPTIONS.filter(
    (option) =>
      option.isAvailable(shipment, order) && isVisibleTo(option, storeType),
  );

/** Available options for a single family (e.g. every agente variant). */
export const availableLabelOptionsByGroup = (
  shipment: ShipmentPrimitives,
  order: LabelOrderContext,
  group: LabelGroup,
  storeType: StoreType,
): LabelOption[] =>
  availableLabelOptions(shipment, order, storeType).filter(
    (option) => option.group === group,
  );

/**
 * Resolves a label option to a URL ready to open/print/download. Rendered
 * variants are fetched as a blob and wrapped in an object URL (revoke via
 * `cleanup`); the carrier label reuses its stored document URL as-is.
 */
const resolveLabelUrl = async (
  shipment: ShipmentPrimitives,
  source: LabelSource,
): Promise<{ url: string; cleanup: () => void }> => {
  if (source.kind === "carrier") {
    return { url: shipment.label?.documentUrl ?? "", cleanup: () => {} };
  }
  const blob = await shipmentRepository.getLabel(shipment.id, source.variant);
  const url = URL.createObjectURL(blob);
  return { url, cleanup: () => URL.revokeObjectURL(url) };
};

/** Message id so repeated failures collapse into one toast. */
const TOAST_ID = "label";

/** El object URL se libera con retraso: la ventana de impresión o la descarga
 * pueden seguir leyéndolo después de abrirse. */
const REVOKE_DELAY_MS = 60_000;

/**
 * Abre la etiqueta en una pestaña nueva y lanza el diálogo de impresión.
 *
 * La ventana se abre **antes** de pedir el PDF, como en `printInvoice`: el
 * `window.open` posterior a la espera pierde la activación del click y el
 * navegador lo bloquea (sobre todo en el celular), dejando el botón sin efecto.
 *
 * La guía del transportista es un documento de otro dominio: se abre y se
 * imprime desde su visor, porque `print()` no se puede llamar entre orígenes.
 */
export const printLabel = async (
  shipment: ShipmentPrimitives,
  source: LabelSource,
): Promise<void> => {
  const carrierUrl =
    source.kind === "carrier" ? shipment.label?.documentUrl ?? "" : null;
  if (carrierUrl === "") return;

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    toast.error(
      "Tu navegador bloqueó la ventana de impresión. Habilita las ventanas emergentes para este sitio.",
      { id: TOAST_ID },
    );
    return;
  }

  if (carrierUrl) {
    printWindow.opener = null;
    printWindow.location.replace(carrierUrl);
    return;
  }

  try {
    const { url, cleanup } = await resolveLabelUrl(shipment, source);
    printWindow.addEventListener("load", () => printWindow.print());
    printWindow.location.replace(url);
    window.setTimeout(cleanup, REVOKE_DELAY_MS);
  } catch (error) {
    printWindow.close();
    toast.error(parseApiError(error), { id: TOAST_ID });
  }
};

/** Downloads a label file (or opens the carrier's document in a new tab). */
export const downloadLabel = async (
  shipment: ShipmentPrimitives,
  source: LabelSource,
  filename: string,
): Promise<void> => {
  if (source.kind === "carrier") {
    if (shipment.label?.documentUrl)
      window.open(shipment.label.documentUrl, "_blank");
    return;
  }
  try {
    const { url, cleanup } = await resolveLabelUrl(shipment, source);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(cleanup, REVOKE_DELAY_MS);
  } catch (error) {
    toast.error(parseApiError(error), { id: TOAST_ID });
  }
};
