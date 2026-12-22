import { orderListViewSchema } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { createCriteriaSchema } from "@contexts/shared/domain/services/CreateCriteriaSchema";
import z from "zod";

// Buscador dedicado por número de orden: igualdad estricta contra
// `references.orderNumber`/`partnerOrderNumber` en el back, no el texto
// libre tolerante a typos de `search` — son dos cajas de búsqueda
// independientes en la UI.
export const findOrdersRequestSchema = createCriteriaSchema(orderListViewSchema).extend({
  orderNumber: z.string().min(1).optional(),
});

export type FindOrdersRequest = z.infer<typeof findOrdersRequestSchema>;
