import { httpClient, httpClientBlob } from "@contexts/shared/infrastructure/http/httpClient";
import { ZodError } from "zod";
import type { AddPaymentRequest } from "../../../application/order/AddPaymentRequest";
import type { AddPaymentNoteRequest } from "../../../application/order/AddPaymentNoteRequest";
import type { ChangeCollectionStatusRequest } from "../../../application/order/ChangeCollectionStatusRequest";
import type { CreateHQOrderRequest } from "../../../application/order/CreateHQOrderRequest";
import type { CreatePartnerOrderRequest } from "../../../application/order/CreatePartnerOrderRequest";
import type { EditOrderRequest } from "../../../application/order/EditOrderRequest";
import { findOrdersResponseSchema, type FindOrdersResponse } from "../../../application/order/FindOrderResponse";
import type { FindOrdersRequest } from "../../../application/order/FindOrdersRequest";
import type { OrderReportResponse } from "../../../application/order/OrderReportResponse";
import {
  sendInvoiceEmailResponseSchema,
  type SendInvoiceEmailResponse,
} from "../../../application/order/SendInvoiceEmailResponse";
import {
  sendCloverCheckoutEmailResponseSchema,
  type SendCloverCheckoutEmailResponse,
} from "../../../application/order/SendCloverCheckoutEmailResponse";
import {
  cloverCheckoutSchema,
  type CloverCheckout,
  type CloverCheckoutEmailRecipient,
  publicCloverCheckoutSchema,
  type PublicCloverCheckout,
} from "../../../domain/schemas/CloverCheckout";
import {
  orderListViewResponseSchema,
  orderResponseSchema,
  type OrderListViewResponse,
  type OrderResponsePrimitives,
} from "../../../application/order/OrderResponse";

function parseOrder(data: unknown, context: string): OrderResponsePrimitives {
  try {
    return orderResponseSchema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      console.error(`[orderRepository] Parse error in ${context}:`, error.issues);
      console.error(`[orderRepository] Raw data received:`, data);
    }
    throw error;
  }
}

function parseFindOrders(data: unknown): FindOrdersResponse {
  try {
    return findOrdersResponseSchema.parse(data);
  } catch (error) {
    if (error instanceof ZodError) {
      console.error(`[orderRepository] Parse error in find:`, error.issues);
      console.error(`[orderRepository] Raw data received:`, data);
    }
    throw error;
  }
}

export const orderRepository = {
  find: async (
    request: Partial<FindOrdersRequest> = {},
  ): Promise<FindOrdersResponse> => {
    const data = await httpClient<unknown>("/order/find", {
      method: "POST",
      body: JSON.stringify({ filters: [], ...request }),
    });
    return parseFindOrders(data);
  },

  findById: async (id: string): Promise<OrderListViewResponse> => {
    const data = await httpClient<unknown>(`/order/${id}`);
    try {
      return orderListViewResponseSchema.parse(data);
    } catch (error) {
      if (error instanceof ZodError) {
        console.error(`[orderRepository] Parse error in findById(${id}):`, error.issues);
        console.error(`[orderRepository] Raw data received:`, data);
      }
      throw error;
    }
  },

  createHQ: async (order: CreateHQOrderRequest): Promise<OrderResponsePrimitives> => {
    const data = await httpClient<unknown>("/order/hq", {
      method: "POST",
      body: JSON.stringify(order),
    });
    return parseOrder(data, "createHQ");
  },

  update: async (id: string, order: EditOrderRequest): Promise<void> => {
    await httpClient<unknown>(`/order/${id}`, {
      method: "PUT",
      body: JSON.stringify(order),
    });
  },

  createPartner: async (
    order: CreatePartnerOrderRequest,
  ): Promise<OrderResponsePrimitives> => {
    const data = await httpClient<unknown>("/order/partner", {
      method: "POST",
      body: JSON.stringify(order),
    });
    return parseOrder(data, "createPartner");
  },

  delete: async (id: string): Promise<void> => {
    await httpClient<unknown>(`/order/${id}`, {
      method: "DELETE",
    });
  },

  addPayment: async (
    id: string,
    payment: AddPaymentRequest,
  ): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/payment`, {
      method: "POST",
      body: JSON.stringify(payment),
    });
  },

  addPaymentNote: async (
    id: string,
    note: AddPaymentNoteRequest,
  ): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/payment-note`, {
      method: "POST",
      body: JSON.stringify(note),
    });
  },

  changeCollectionStatus: async (
    id: string,
    data: ChangeCollectionStatusRequest,
  ): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/collection-status`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  },

  removePayment: async (id: string, paymentId: string): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/payment/${paymentId}`, {
      method: "DELETE",
    });
  },

  /** El libro del socio con su cliente, aparte del de JBG. Solo acepta los tres
   * instrumentos y la moneda de la venta: lo valida el value object. */
  addPartnerSalePayment: async (
    id: string,
    payment: AddPaymentRequest,
  ): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/partner-sale/payment`, {
      method: "POST",
      body: JSON.stringify(payment),
    });
  },

  removePartnerSalePayment: async (
    id: string,
    paymentId: string,
  ): Promise<void> => {
    await httpClient<unknown>(
      `/order/${id}/partner-sale/payment/${paymentId}`,
      { method: "DELETE" },
    );
  },

  clearPayments: async (id: string): Promise<void> => {
    await httpClient<unknown>(`/order/${id}/payments`, {
      method: "DELETE",
    });
  },

  createCloverCheckout: async (
    id: string,
    amount: { amount: number; currency: "USD" },
  ): Promise<CloverCheckout> => {
    const data = await httpClient<unknown>(`/order/${id}/clover-checkout`, {
      method: "POST",
      body: JSON.stringify({ amount }),
    });
    return cloverCheckoutSchema.parse(data);
  },

  findCloverCheckout: async (id: string): Promise<CloverCheckout | null> => {
    const data = await httpClient<unknown>(`/order/${id}/clover-checkout`);
    return cloverCheckoutSchema.nullable().parse(data);
  },

  findPublicCloverCheckout: async (
    publicToken: string,
  ): Promise<PublicCloverCheckout> => {
    const data = await httpClient<unknown>(
      `/clover-checkout/${encodeURIComponent(publicToken)}`,
    );
    return publicCloverCheckoutSchema.parse(data);
  },

  sendCloverCheckoutEmail: async (
    orderId: string,
    recipient: CloverCheckoutEmailRecipient,
  ): Promise<SendCloverCheckoutEmailResponse> => {
    const data = await httpClient<unknown>(
      `/order/${orderId}/clover-checkout/email`,
      { method: "POST", body: JSON.stringify({ recipient }) },
    );
    return sendCloverCheckoutEmailResponseSchema.parse(data);
  },

  report: async (
    request: Partial<Pick<FindOrdersRequest, "filters" | "search">> & { currency?: string } = {},
  ): Promise<OrderReportResponse> => {
    return httpClient<OrderReportResponse>("/order/report", {
      method: "POST",
      body: JSON.stringify({
        filters: request.filters ?? [],
        search: request.search,
        currency: request.currency ?? "USD",
      }),
    });
  },

  /** `variant` elige qué factura arma el backend: la de JBG (por omisión) o la
   * que el socio le entrega a su propio cliente. */
  getInvoicePdf: async (
    orderId: string,
    variant: "jbg" | "partner" = "jbg",
  ): Promise<Blob> => {
    return httpClientBlob(`/invoice/${orderId}/pdf?variant=${variant}`);
  },

  sendInvoiceEmail: async (
    orderId: string,
  ): Promise<SendInvoiceEmailResponse> => {
    const data = await httpClient<unknown>(`/invoice/${orderId}/email`, {
      method: "POST",
    });
    return sendInvoiceEmailResponseSchema.parse(data);
  },
};
