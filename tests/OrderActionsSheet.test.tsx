import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { ApiError } from "@contexts/shared/infrastructure/http/errors";

const { findById, authUser } = vi.hoisted(() => ({
  findById: vi.fn(),
  authUser: {
    role: { permissions: ["CAN_EDIT_HQ_ORDERS", "CAN_EDIT_PARTNER_ORDERS", "CAN_VIEW_SHIPMENT_LABEL"] },
    store: { type: "HQ" },
  },
}));

vi.mock("@contexts/sales/infrastructure/services/orders/orderRepository", () => ({
  orderRepository: { findById },
}));
vi.mock("@contexts/iam/infrastructure/hooks/auth/useAuth", () => ({ useAuth: () => ({ user: authUser }) }));
vi.mock("@contexts/order-flow/domain/services/orderProgress", () => ({
  ORDER_MILESTONES: ["Recolección", "Bodega"],
  orderProgress: () => ({ reached: 1, tone: "transit", hint: "", label: "En tránsito", detail: "", incident: null }),
}));
vi.mock("@contexts/order-flow/ui/components/order/OrderProgressBar", () => ({ OrderProgressBar: () => null }));
vi.mock("@contexts/order-flow/ui/components/order/orders-table/CurrencyAmount", () => ({ CurrencyAmount: () => null }));
vi.mock("@contexts/order-flow/ui/components/order/orders-table/OrderPaymentControl", () => ({
  OrderPaymentControl: () => <span>pago</span>,
}));
vi.mock("@contexts/order-flow/ui/components/order/orders-table/OrderCollectionControl", () => ({
  OrderCollectionControl: () => <span>cobranza</span>,
}));

import { OrdersTable } from "@contexts/order-flow/ui/components/order/orders-table/OrdersTable";

const money = { amount: 100, currency: "MXN" };

function order(id: string, partnerOrderNumber: string | null = null): OrderListView {
  return {
    id,
    type: "HQ",
    status: "CANCELLED",
    emptyBoxDelivery: false,
    homePickup: false,
    createdAt: "2026-12-20T10:00:00Z",
    createdBy: { name: "Laura" },
    store: { name: "Matriz" },
    references: { orderNumber: `3287${id}`, partnerOrderNumber },
    origin: { name: "Ana", email: "ana@example.com", phone: "3312345678" },
    destination: {
      name: "Luis",
      phone: "3387654321",
      address: { address1: "Av. Vallarta 1", address2: "", city: "Guadalajara", province: "Jal.", zip: "44160", country: "MX", reference: "" },
    },
    financials: { tariff: money, totalBilled: money, totalPrice: money, partnerSale: null },
    shipment: {
      id: `s${id}`,
      status: "FULFILLED",
      providerShipmentId: "p",
      provider: { providerName: "Estafeta" },
      label: { trackingNumber: "6058277365651709009524", trackingUrl: null, documentUrl: null },
    },
  } as unknown as OrderListView;
}

const handlers = () => ({
  onOpenDetail: vi.fn(),
  onPrintLabel: vi.fn(),
  onPrintInvoice: vi.fn(),
  onSendInvoiceEmail: vi.fn(),
  onEdit: vi.fn(),
  onCompleteSale: vi.fn(),
  onDelete: vi.fn(),
});

interface MountOptions {
  client?: QueryClient;
  downloadingInvoice?: string | null;
  canEdit?: boolean;
}

function mount(orders: OrderListView[], options: MountOptions = {}) {
  const h = handlers();
  const client =
    options.client ?? new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = (list: OrderListView[], downloadingInvoice = options.downloadingInvoice ?? null) => (
    <QueryClientProvider client={client}>
      <OrdersTable
        orders={list}
        canEdit={() => options.canEdit ?? false}
        canEditHQ
        canDelete={() => true}
        access={{ financials: true, collection: true }}
        isHidden={() => false}
        downloadingLabel={null}
        downloadingInvoice={downloadingInvoice}
        sendingInvoiceOrderId={null}
        {...h}
      />
    </QueryClientProvider>
  );
  const view = render(ui(orders));
  return {
    h,
    client,
    rerenderWith: (list: OrderListView[], downloadingInvoice?: string | null) =>
      view.rerender(ui(list, downloadingInvoice)),
  };
}

const sheet = () => within(screen.getByRole("dialog"));
const openSheet = () => {
  fireEvent.click(screen.getByRole("button", { name: /Acciones de la orden/ }));
  return sheet();
};
const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

beforeEach(() => {
  findById.mockReset();
});

describe("hoja de acciones del celular", () => {
  it("tocar dentro de la hoja no abre el detalle de la orden", () => {
    const { h } = mount([order("1")]);
    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Imprimir factura" }));
    fireEvent.click(sheet().getByText("Dirección de entrega"));
    expect(h.onOpenDetail).not.toHaveBeenCalled();
    expect(h.onPrintInvoice).toHaveBeenCalledWith(expect.objectContaining({ id: "1" }), "jbg");
  });

  it("tocar fuera la cierra sin abrir el detalle", async () => {
    const { h } = mount([order("1")]);
    openSheet();
    const overlay = document.querySelector('[data-slot="sheet-overlay"]');
    expect(overlay).not.toBeNull();
    // Radix empieza a escuchar los toques de fuera en el siguiente tick.
    await act(() => new Promise((r) => setTimeout(r, 0)));
    fireEvent.pointerDown(overlay as Element);
    fireEvent.click(overlay as Element);
    await expectClosed();
    expect(h.onOpenDetail).not.toHaveBeenCalled();
  });

  it("imprimir la deja abierta y muestra que está cargando", () => {
    const { h, rerenderWith } = mount([order("1")]);
    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Imprimir factura" }));
    expect(h.onPrintInvoice).toHaveBeenCalled();
    rerenderWith([order("1")], "1");
    expect(sheet().getByRole("button", { name: "Imprimir factura" })).toBeDisabled();
  });

  it("editar, enviar por correo y eliminar la cierran", async () => {
    const { h } = mount([{ ...order("1"), status: "IN_PROGRESS" } as OrderListView], { canEdit: true });
    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: /Editar orden/ }));
    expect(h.onEdit).toHaveBeenCalled();
    await expectClosed();

    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Enviar factura por correo" }));
    expect(h.onSendInvoiceEmail).toHaveBeenCalled();
    await expectClosed();

    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Eliminar orden" }));
    expect(h.onDelete).toHaveBeenCalled();
    await expectClosed();
  });

  it("muestra lo que en escritorio está en tooltips: teléfonos, dirección y la guía completa", () => {
    mount([order("1")]);
    openSheet();
    expect(sheet().getByRole("link", { name: /3312345678/ })).toHaveAttribute("href", "tel:3312345678");
    expect(sheet().getByText("Av. Vallarta 1")).toBeInTheDocument();
    expect(sheet().getByText(/Guía 6058277365651709009524/)).toBeInTheDocument();
  });

  it("si la orden sale de la lista, muestra la foto y después lo que trae la query", async () => {
    let resolve!: (o: OrderListView) => void;
    findById.mockReturnValue(new Promise((r) => (resolve = r)));
    const { rerenderWith } = mount([order("1")]);
    openSheet();

    rerenderWith([]);
    expect(sheet().getByText("#32871")).toBeInTheDocument();
    await act(async () => resolve(order("1", "A-9")));
    expect(findById).toHaveBeenCalledWith("1");
    await waitFor(() => expect(sheet().getByText("#32871 · #A-9")).toBeInTheDocument());
  });

  it("una caché vieja del detalle no pisa la foto", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(["orders", "1"], order("1", "VIEJA"), { updatedAt: Date.now() - 60_000 });
    findById.mockReturnValue(new Promise(() => {}));
    const { rerenderWith } = mount([order("1")], { client });
    openSheet();
    rerenderWith([]);
    expect(sheet().getByText("#32871")).toBeInTheDocument();
    expect(sheet().queryByText(/VIEJA/)).not.toBeInTheDocument();
  });

  it("no se reabre sola cuando la orden vuelve a la lista", async () => {
    findById.mockResolvedValue(order("1"));
    const { rerenderWith } = mount([order("1")]);
    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Cerrar" }));
    await expectClosed();
    rerenderWith([]);
    rerenderWith([order("1")]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cerrada no pide la orden aunque ya no esté en la lista", async () => {
    const { rerenderWith } = mount([order("1")]);
    openSheet();
    fireEvent.click(sheet().getByRole("button", { name: "Cerrar" }));
    await expectClosed();
    rerenderWith([]);
    await act(async () => {});
    expect(findById).not.toHaveBeenCalled();
  });

  it("si la orden ya no existe, se cierra", async () => {
    findById.mockRejectedValue(new ApiError(null, "No existe", 404));
    const { rerenderWith } = mount([order("1")]);
    openSheet();
    rerenderWith([]);
    await expectClosed();
  });

  it("si no se pudo leer nunca, se cierra; con datos ya leídos, un error no la cierra", async () => {
    findById.mockResolvedValueOnce(order("1", "A-9")).mockRejectedValue(new Error("red"));
    const { rerenderWith, client } = mount([order("1")]);
    openSheet();
    rerenderWith([]);
    await waitFor(() => expect(sheet().getByText("#32871 · #A-9")).toBeInTheDocument());

    await act(async () => {
      await client.invalidateQueries({ queryKey: ["orders"] });
    });
    expect(findById).toHaveBeenCalledTimes(2);
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
  });

  it("un error de una apertura anterior no cierra la siguiente", async () => {
    findById.mockRejectedValueOnce(new Error("red"));
    const { rerenderWith } = mount([order("1")]);
    openSheet();
    rerenderWith([]);
    await expectClosed();

    rerenderWith([order("1")]);
    openSheet();
    findById.mockReturnValue(new Promise(() => {}));
    rerenderWith([]);
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(screen.getByRole("dialog")).toHaveAttribute("data-state", "open");
  });
});
