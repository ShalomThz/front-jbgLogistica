import { z } from "zod";
import { ownershipTypes } from "@contexts/sales/domain/schemas/value-objects/Package";
import { dimensionUnits } from "@contexts/shared/domain/schemas/Dimensions";
import { createAddressSchema } from "@contexts/shared/domain/schemas/address/Address";
import { optionalEmailSchema } from "@contexts/shared/domain/schemas/Email";

// --- Contact with address (sender/recipient) ---

export const contactWithAddressSchema = z
  .object({
    id: z.string().nullable(),
    customerNumber: z.number().nullable().optional(),
    photo: z.string().nullable(),
    name: z.string().min(1, "El nombre es requerido"),
    company: z.string().min(3, "La empresa debe tener al menos 3 caracteres"),
    email: optionalEmailSchema,
    // Diez dígitos pelados: sin lada, sin paréntesis ni guiones. El input filtra
    // mientras se escribe, así que esta regla casi nunca se ve — salta al editar
    // una orden vieja, que sí pudo guardarse con formato.
    phone: z
      .string()
      .min(1, "El teléfono es requerido")
      .max(10, "Máximo 10 dígitos")
      .regex(/^\d*$/, "Solo números, sin espacios ni símbolos"),
    // Opcional, y solo llega a la ficha del cliente si se tilda "guardar": la
    // orden lleva un teléfono nada más, el de `CustomerProfile`.
    secondaryPhone: z
      .string()
      .max(10, "Máximo 10 dígitos")
      .regex(/^\d*$/, "Solo números, sin espacios ni símbolos")
      .nullish(),
    address: createAddressSchema,
    save: z.boolean(),
  });

// --- Base package (shared dimensions) ---

export const basePackageSchema = z.object({
  boxId: z.string().min(1, "Selecciona una caja"),
  ownership: z.enum(ownershipTypes),
  packageType: z.string(),
  length: z.string().refine((v) => parseFloat(v) > 0, "El largo debe ser mayor a 0"),
  width: z.string().refine((v) => parseFloat(v) > 0, "El ancho debe ser mayor a 0"),
  height: z.string().refine((v) => parseFloat(v) > 0, "El alto debe ser mayor a 0"),
  dimensionUnit: z.enum(dimensionUnits),
});

// --- Cost breakdown ---

export const costBreakdownSchema = z.object({
  insurance: z.string(),
  tools: z.string(),
  additionalCost: z.string(),
  wrap: z.string(),
  tape: z.string(),
});

// --- Base form (shared between HQ and Partner) ---

export const baseOrderFormSchema = z.object({
  orderData: z.object({
    orderNumber: z.string(),
    partnerOrderNumber: z.string(),
    // Solo UI: el back prohíbe a propósito mandar un consolidado al crear la
    // orden (se asigna después, desde Consolidados). Elegirlo aquí dispara,
    // tras crear la orden, la misma llamada de "agregar a consolidado" que ya
    // existe — ver useOrderConsolidationLink.
    consolidationId: z.string().nullable(),
  }),
  sender: contactWithAddressSchema,
  // Skydropx rechaza la guía si el nombre del destinatario pasa de 30
  // caracteres ("Dirección de destino nombre es demasiado largo"). Se frena
  // acá, no después de cobrar.
  recipient: contactWithAddressSchema.extend({
    name: z
      .string()
      .min(1, "El nombre es requerido")
      .max(30, "Máximo 30 caracteres (límite de la paquetería)"),
  }),
  package: basePackageSchema,
  /** "Dejar caja vacía a domicilio": el chofer la deja y luego la recolecta. */
  emptyBoxDelivery: z.boolean(),
  /** "Recolección a domicilio": el chofer recoge la caja ya empacada del
   * remitente. Excluyente con emptyBoxDelivery. */
  homePickup: z.boolean(),
  customerSignature: z.string().nullable(),
  /** La nota que se imprime en la factura, bajo "Comentarios e instrucciones
   * especiales". Sin validación: es texto libre y casi siempre va vacía.
   *
   * Vive acá y no en cada formulario porque el papel es el mismo para HQ y para
   * el socio. */
  notes: z.string(),
  shippingService: z.object({
    currency: z.string(),
    costBreakdownCurrency: z.string(),
    costBreakdown: costBreakdownSchema,
    discount: z.object({
      amount: z.string(),
      currency: z.string(),
      concept: z.string(),
    }),
  }),
});

export type BaseOrderFormValues = z.infer<typeof baseOrderFormSchema>;
