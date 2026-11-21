import { describe, expect, it } from "vitest";
import { collectionWarnings, type CollectionStatus } from "@contexts/shared/domain/schemas/CollectionStatus";
import type { PaymentStatus } from "@contexts/shared/domain/schemas/PaymentStatus";

const usd = (amount: number) => ({ amount, currency: "USD" });

const order = ({
  status = "PENDING",
  paymentStatus = "UNPAID",
  totalBilled = usd(100),
  paid = [],
}: {
  status?: CollectionStatus;
  paymentStatus?: PaymentStatus;
  totalBilled?: { amount: number; currency: string } | null;
  paid?: number[];
} = {}) => ({
  financials: {
    collection: { status },
    paymentStatus,
    isPaid: paymentStatus === "PAID",
    totalBilled,
    payments: paid.map((amount) => ({ amount: usd(amount), exchangeRate: null })),
  },
});

describe("collectionWarnings", () => {
  it("avisa al confirmar una orden sin pagos", () => {
    expect(collectionWarnings(order(), "CONFIRMED")).toEqual(["Esta orden no tiene pagos registrados."]);
  });

  it("al confirmar con pago parcial dice cuánto falta", () => {
    expect(collectionWarnings(order({ paymentStatus: "PARTIALLY_PAID", paid: [40] }), "CONFIRMED")).toEqual([
      "Faltan $60.00 USD por pagar de $100.00 USD.",
    ]);
  });

  it("confirmar una orden pagada no pregunta nada", () => {
    expect(collectionWarnings(order({ paymentStatus: "PAID", paid: [100] }), "CONFIRMED")).toEqual([]);
  });

  it("avisa al mandar la cuenta de una orden sin total facturado", () => {
    expect(collectionWarnings(order({ totalBilled: null }), "ACCOUNT_SENT")).toEqual([
      "La orden todavía no tiene total facturado.",
    ]);
  });

  it("avisa al sacar una orden de Confirmado", () => {
    expect(collectionWarnings(order({ status: "CONFIRMED", paymentStatus: "PAID" }), "PAYMENT_SENT")).toEqual([
      'Esta orden ya estaba confirmada. Se regresará a "Pago enviado".',
    ]);
  });

  it("los demás cambios se guardan sin preguntar", () => {
    expect(collectionWarnings(order(), "PAYMENT_SENT")).toEqual([]);
    expect(collectionWarnings(order(), "ACCOUNT_SENT")).toEqual([]);
  });
});
