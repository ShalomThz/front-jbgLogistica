import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";

vi.mock("@contexts/iam/infrastructure/hooks/auth/useAuth", () => ({
  useAuth: () => ({ user: { role: { permissions: [] }, store: { type: "HQ" } } }),
}));

import { OrderActionsMenu } from "@contexts/order-flow/ui/components/order/orders-table/OrderActionsMenu";
import { OrderCollectionControl } from "@contexts/order-flow/ui/components/order/orders-table/OrderCollectionControl";

const noop = () => {};

const order = {
  id: "o1",
  type: "HQ",
  status: "COMPLETED",
  emptyBoxDelivery: false,
  homePickup: false,
  references: { orderNumber: null, partnerOrderNumber: null },
  origin: { email: null },
  financials: {
    tariff: null,
    totalBilled: null,
    partnerSale: null,
    payments: [],
    collection: { status: "ACCOUNT_SENT", updatedByName: "Laura", updatedAt: "2026-12-22T14:05:00Z" },
  },
  shipment: null,
} as unknown as OrderListView;

describe("OrderActionsMenu", () => {
  it("sin acciones no muestra el botón", () => {
    const { container } = render(
      <OrderActionsMenu
        order={order}
        canEdit={false}
        canEditHQ={false}
        canDelete={false}
        downloadingLabel={null}
        downloadingInvoice={null}
        sendingInvoiceOrderId={null}
        onEdit={noop}
        onCompleteSale={noop}
        onPrintLabel={noop}
        onPrintInvoice={noop}
        onSendInvoiceEmail={noop}
        onDelete={noop}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("OrderCollectionControl", () => {
  const mount = (exactDate?: boolean) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <OrderCollectionControl order={order} canEdit={false} exactDate={exactDate} />
      </QueryClientProvider>,
    );

  it("con exactDate escribe la fecha exacta del último cambio", () => {
    mount(true);
    const exact = new Date("2026-12-22T14:05:00Z").toLocaleString("es-MX", { dateStyle: "short", timeStyle: "short" });
    expect(screen.getByText(`Laura · ${exact}`)).toBeInTheDocument();
  });

  it("sin exactDate la deja en el tooltip, como siempre", () => {
    mount();
    expect(screen.getByText(/· Laura$/)).toHaveAttribute("title", expect.stringContaining("Laura ·"));
  });
});
