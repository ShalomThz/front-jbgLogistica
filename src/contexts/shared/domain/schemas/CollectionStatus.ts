import type { StatusTone } from "./StatusTone";
import { resolveBilledBalance, resolvePaymentStatus, type PaymentStatus } from "./PaymentStatus";

/**
 * En qué paso va el cobro de la orden. Lo elige HQ a mano —espejo de
 * `COLLECTION_STATUSES` del back— y nada lo mueve solo: `paymentStatus` dice
 * cuánto se pagó; éste, qué se hizo para cobrarlo.
 */
export const COLLECTION_STATUSES = ["PENDING", "ACCOUNT_SENT", "PAYMENT_SENT", "CONFIRMED"] as const;

export type CollectionStatus = (typeof COLLECTION_STATUSES)[number];

export const COLLECTION_STATUS_LABELS: Record<CollectionStatus, string> = {
  PENDING: "Pendiente",
  ACCOUNT_SENT: "Cuenta enviada",
  PAYMENT_SENT: "Pago enviado",
  CONFIRMED: "Confirmado",
};

/** Qué es la cobranza, dicho una vez: lo usan el encabezado de la columna y la
 * hoja de acciones del celular. */
export const COLLECTION_HINT =
  'Seguimiento manual del cobro: cuenta enviada, pago enviado, confirmado. No cambia el pago; eso es "Pago JBG".';

/** Qué significa cada paso, para quien elige en la lista. */
export const COLLECTION_STATUS_DESCRIPTIONS: Record<CollectionStatus, string> = {
  PENDING: "Falta mandarle la cuenta al cliente",
  ACCOUNT_SENT: "Ya tiene la cuenta; falta que pague",
  PAYMENT_SENT: "Dice que pagó; falta confirmarlo",
  CONFIRMED: "El pago ya está confirmado",
};

/** De quién es la pelota (ver `StatusTone`): ámbar cuando HQ tiene que hacer
 * algo —mandar la cuenta, confirmar el pago—, gris mientras se espera al
 * cliente, verde al confirmarse. */
export const COLLECTION_STATUS_TONE: Record<CollectionStatus, StatusTone> = {
  PENDING: "waiting",
  ACCOUNT_SENT: "draft",
  PAYMENT_SENT: "waiting",
  CONFIRMED: "done",
};

/** Lo mínimo de la orden que miran los avisos. Estructural para no acoplar
 * `shared` con `sales`. */
interface CollectionWarningSource {
  financials: {
    collection: { status: CollectionStatus };
    paymentStatus?: PaymentStatus;
    isPaid: boolean;
    totalBilled: { amount: number; currency: string } | null;
    payments: {
      amount: { amount: number; currency: string };
      exchangeRate?: { to: string; rate: number } | null;
    }[];
  };
}

/**
 * Lo que conviene saber antes de poner `next`. No bloquea nada: el estatus es
 * manual y el back acepta cualquiera; esto solo hace que quien lo cambia lo
 * vea antes de confirmar. Vacío = se guarda sin preguntar.
 */
export const collectionWarnings = (order: CollectionWarningSource, next: CollectionStatus): string[] => {
  const { financials } = order;
  const warnings: string[] = [];
  const current = financials.collection.status;

  if (next === "CONFIRMED") {
    const paymentStatus = resolvePaymentStatus(financials);
    if (paymentStatus === "UNPAID") {
      warnings.push("Esta orden no tiene pagos registrados.");
    } else if (paymentStatus === "PARTIALLY_PAID") {
      const balance = resolveBilledBalance(financials);
      const currency = financials.totalBilled?.currency ?? "";
      warnings.push(
        balance
          ? `Faltan $${balance.pending.toFixed(2)} ${currency} por pagar de $${balance.total.toFixed(2)} ${currency}.`
          : "La orden tiene un pago parcial: todavía no está pagada completa.",
      );
    }
  }

  if (next === "ACCOUNT_SENT" && !financials.totalBilled) {
    warnings.push("La orden todavía no tiene total facturado.");
  }

  if (current === "CONFIRMED" && next !== "CONFIRMED") {
    warnings.push(`Esta orden ya estaba confirmada. Se regresará a "${COLLECTION_STATUS_LABELS[next]}".`);
  }

  return warnings;
};
