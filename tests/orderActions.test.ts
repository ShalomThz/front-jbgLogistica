import { describe, expect, it, vi } from "vitest";
import type { UserListViewPrimitives } from "@contexts/iam/domain/schemas/user/User";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import {
  buildOrderActions,
  canSendInvoiceEmail,
  groupOrderActions,
  orderEditBlockReason,
  orderLabelOptions,
  orderReferenceLabel,
  type BuildOrderActionsInput,
} from "@contexts/order-flow/ui/components/order/orderActions";
import {
  LABEL_PENDING_REASON,
  SALE_PROCESSED_REASON,
} from "@contexts/order-flow/ui/components/order/DisabledReason";
import { LABEL_OPTIONS } from "@contexts/shipping/ui/labels/labelOptions";

const money = { amount: 100, currency: "MXN" };

function order(overrides: Record<string, unknown> = {}, shipment: Record<string, unknown> = {}): OrderListView {
  return {
    id: "o1",
    type: "HQ",
    status: "IN_PROGRESS",
    emptyBoxDelivery: false,
    homePickup: false,
    references: { orderNumber: "32871", partnerOrderNumber: null },
    origin: { name: "Ana", email: "ana@example.com", phone: "1" },
    financials: { tariff: money, totalBilled: money, partnerSale: null },
    shipment: {
      id: "s1",
      status: "FULFILLED",
      label: { trackingNumber: "T1" },
      providerShipmentId: "p1",
      ...shipment,
    },
    ...overrides,
  } as unknown as OrderListView;
}

function user(permissions: string[], storeType = "HQ"): UserListViewPrimitives {
  return { role: { permissions }, store: { type: storeType } } as unknown as UserListViewPrimitives;
}

function input(overrides: Partial<BuildOrderActionsInput> = {}): BuildOrderActionsInput {
  return {
    order: order(),
    labelOptions: [],
    canEdit: true,
    canEditHQ: true,
    canDelete: false,
    canSendEmail: false,
    loading: { downloadingLabel: null, downloadingInvoice: null, sendingInvoiceOrderId: null },
    handlers: {
      onEdit: vi.fn(),
      onCompleteSale: vi.fn(),
      onPrintLabel: vi.fn(),
      onPrintInvoice: vi.fn(),
      onSendInvoiceEmail: vi.fn(),
      onDelete: vi.fn(),
    },
    ...overrides,
  };
}

const ids = (overrides: Partial<BuildOrderActionsInput>) =>
  buildOrderActions(input(overrides)).map((a) => a.id);

describe("buildOrderActions", () => {
  it("ofrece, en el orden del menú, edición, documentos y borrado", () => {
    const partnerOrder = order(
      { type: "PARTNER", financials: { tariff: money, totalBilled: money, partnerSale: { total: money } } },
      { status: "AT_WAREHOUSE" },
    );
    expect(
      ids({
        order: partnerOrder,
        labelOptions: LABEL_OPTIONS.filter((o) => o.id === "cargo"),
        canDelete: true,
        canSendEmail: true,
      }),
    ).toEqual([
      "edit",
      "complete-sale",
      "label-cargo",
      "invoice-partner",
      "invoice",
      "invoice-email",
      "delete",
    ]);
  });

  it("sin permisos de edición no ofrece editar ni completar", () => {
    expect(ids({ canEdit: false, canEditHQ: false })).toEqual(["invoice"]);
  });

  it("una orden cerrada no se edita ni se completa", () => {
    for (const status of ["COMPLETED", "CANCELLED"]) {
      expect(ids({ order: order({ status, type: "PARTNER" }) })).not.toContain("edit");
      expect(ids({ order: order({ status, type: "PARTNER" }) })).not.toContain("complete-sale");
    }
  });

  it("con la guía en creación editar y completar quedan desactivados y dicen por qué", () => {
    const pending = order({ type: "PARTNER" }, { status: "PROVIDER_SELECTED", label: null });
    const actions = buildOrderActions(input({ order: pending }));
    for (const id of ["edit", "complete-sale"]) {
      const action = actions.find((a) => a.id === id);
      expect(action).toMatchObject({ disabled: true, disabledReason: LABEL_PENDING_REASON });
    }
  });

  it("completar venta solo en órdenes de agente", () => {
    expect(ids({})).not.toContain("complete-sale");
  });

  it("la carga de una etiqueta la desactiva y la marca", () => {
    const actions = buildOrderActions(
      input({
        labelOptions: LABEL_OPTIONS.filter((o) => o.id === "cargo"),
        loading: { downloadingLabel: "o1", downloadingInvoice: null, sendingInvoiceOrderId: null },
      }),
    );
    expect(actions.find((a) => a.id === "label-cargo")).toMatchObject({ disabled: true, loading: true });
  });

  it("el correo dice que se está enviando", () => {
    const actions = buildOrderActions(
      input({
        canSendEmail: true,
        loading: { downloadingLabel: null, downloadingInvoice: null, sendingInvoiceOrderId: "o1" },
      }),
    );
    expect(actions.find((a) => a.id === "invoice-email")).toMatchObject({
      label: "Enviando factura...",
      disabled: true,
    });
  });

  it("solo lo que navega o abre otro diálogo cierra la hoja", () => {
    const actions = buildOrderActions(
      input({
        order: order({ type: "PARTNER", financials: { tariff: money, totalBilled: money, partnerSale: { total: money } } }, { status: "AT_WAREHOUSE" }),
        labelOptions: LABEL_OPTIONS.filter((o) => o.id === "cargo"),
        canDelete: true,
        canSendEmail: true,
      }),
    );
    const closing = actions.filter((a) => a.closesSheet).map((a) => a.id);
    expect(closing).toEqual(["edit", "complete-sale", "invoice-email", "delete"]);
  });

  it("cada acción llama a su handler con la orden", () => {
    const base = input({ canSendEmail: true });
    const actions = buildOrderActions(base);
    actions.find((a) => a.id === "invoice")?.onSelect();
    actions.find((a) => a.id === "invoice-email")?.onSelect();
    expect(base.handlers.onPrintInvoice).toHaveBeenCalledWith(base.order, "jbg");
    expect(base.handlers.onSendInvoiceEmail).toHaveBeenCalledWith(base.order);
  });

  it("la factura de agente se pide como tal", () => {
    const base = input({
      order: order({ type: "PARTNER", financials: { tariff: money, totalBilled: money, partnerSale: { total: money } } }),
    });
    buildOrderActions(base).find((a) => a.id === "invoice-partner")?.onSelect();
    expect(base.handlers.onPrintInvoice).toHaveBeenCalledWith(base.order, "partner");
  });

  it("agrupa sin grupos vacíos", () => {
    const groups = groupOrderActions(buildOrderActions(input({ canEdit: false, canEditHQ: false, canDelete: true })));
    expect(groups.map((g) => g[0].group)).toEqual(["documents", "danger"]);
  });
});

describe("orderEditBlockReason", () => {
  it("guía en creación", () => {
    expect(orderEditBlockReason(order({}, { status: "PROVIDER_SELECTED", label: null }))).toBe(LABEL_PENDING_REASON);
  });
  it("venta del agente ya procesada", () => {
    expect(orderEditBlockReason(order({ type: "PARTNER" }, { status: "FULFILLED" }))).toBe(SALE_PROCESSED_REASON);
  });
  it("una HQ con la venta hecha se puede editar", () => {
    expect(orderEditBlockReason(order({}, { status: "FULFILLED" }))).toBeNull();
  });
});

describe("canSendInvoiceEmail", () => {
  it("orden HQ: hace falta editar HQ", () => {
    expect(canSendInvoiceEmail(order(), user(["CAN_EDIT_PARTNER_ORDERS"]))).toBe(false);
    expect(canSendInvoiceEmail(order(), user(["CAN_EDIT_HQ_ORDERS"]))).toBe(true);
  });
  it("orden de agente: basta editar de agente o de HQ", () => {
    const partner = order({ type: "PARTNER" });
    expect(canSendInvoiceEmail(partner, user(["CAN_EDIT_HQ_ORDERS"]))).toBe(true);
    expect(canSendInvoiceEmail(partner, user(["CAN_EDIT_PARTNER_ORDERS"]))).toBe(true);
    expect(canSendInvoiceEmail(partner, user([]))).toBe(false);
  });
  it("sin correo o sin factura no se ofrece", () => {
    const editor = user(["CAN_EDIT_HQ_ORDERS"]);
    expect(canSendInvoiceEmail(order({ origin: { name: "Ana", email: null, phone: "1" } }), editor)).toBe(false);
    expect(canSendInvoiceEmail(order({ references: { orderNumber: null, partnerOrderNumber: null } }), editor)).toBe(false);
  });
});

describe("orderLabelOptions", () => {
  it("sin permiso de ver etiquetas no hay ninguna", () => {
    expect(orderLabelOptions(order(), user([]))).toEqual([]);
  });
  it("JBG ve las internas; el agente solo la suya", () => {
    const partner = order({ type: "PARTNER" });
    expect(orderLabelOptions(partner, user(["CAN_VIEW_SHIPMENT_LABEL"])).map((o) => o.id)).toEqual([
      "cargo",
      "agente",
      "agente-cliente",
      "anticipo",
    ]);
    expect(
      orderLabelOptions(partner, user(["CAN_VIEW_SHIPMENT_LABEL"], "PARTNER")).map((o) => o.id),
    ).toEqual(["anticipo"]);
  });
});

describe("orderReferenceLabel", () => {
  it("junta los números que haya, o vacío", () => {
    expect(orderReferenceLabel({ orderNumber: "1", partnerOrderNumber: "A-2" })).toBe("#1 · #A-2");
    expect(orderReferenceLabel({ orderNumber: null, partnerOrderNumber: null })).toBe("");
  });
});
