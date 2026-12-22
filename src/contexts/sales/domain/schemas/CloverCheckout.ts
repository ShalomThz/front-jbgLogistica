import { moneySchema } from "@contexts/shared/domain/schemas/Money";
import z from "zod";

export const cloverCheckoutSchema = z.object({
  id: z.string(),
  orderId: z.string(),
  checkoutSessionId: z.string(),
  publicToken: z.string(),
  href: z.string().url(),
  // Lo que se abona a la orden, sin el cargo por procesamiento.
  amount: moneySchema,
  // Cargo por pago con tarjeta (3% de `amount`) — el cliente lo paga, pero
  // no cuenta como abono a la orden. `.default(...)`: checkouts de antes de
  // este campo no traen la llave.
  feeAmount: moneySchema.default({ amount: 0, currency: "USD" }),
  status: z.enum(["PENDING", "APPROVED", "DECLINED", "EXPIRED"]),
  cloverPaymentId: z.string().nullable(),
  createdBy: z.string(),
  expiresAt: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CloverCheckout = z.infer<typeof cloverCheckoutSchema>;

export const publicCloverCheckoutSchema = cloverCheckoutSchema.pick({
  amount: true,
  feeAmount: true,
  status: true,
  expiresAt: true,
});

export type PublicCloverCheckout = z.infer<typeof publicCloverCheckoutSchema>;

/** A quién se le manda el enlace: el remitente (`origin`) o el destinatario
 * (`destination`) de la orden — cada orden guarda ambos correos y no siempre
 * quien paga es el mismo que aparece primero en el envío. */
export const cloverCheckoutEmailRecipients = ["origin", "destination"] as const;
export type CloverCheckoutEmailRecipient =
  (typeof cloverCheckoutEmailRecipients)[number];
