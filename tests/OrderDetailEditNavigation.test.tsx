import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";

vi.mock("@contexts/iam/infrastructure/hooks/auth/useAuth", () => ({
  useAuth: () => ({
    user: { id: "u1", role: { permissions: ["CAN_EDIT_HQ_ORDERS"] }, store: { id: "st1", type: "HQ" } },
  }),
}));
vi.mock("@contexts/inventory/infrastructure/hooks/boxes/useBoxes", () => ({ useBoxes: () => ({ boxes: [] }) }));
vi.mock("@contexts/shared/infrastructure/hooks/media/useMedia", () => ({
  useMedia: () => ({ data: null, isLoading: false }),
}));

import { OrderDetailDialog } from "@contexts/order-flow/ui/components/order/detail/OrderDetailDialog";

const money = { amount: 100, currency: "MXN" };
const addr = { address1: "Calle 1", address2: "", city: "GDL", province: "Jal", zip: "1", country: "MX", reference: "" };
const order = {
  id: "o1", type: "HQ", status: "DRAFT", emptyBoxDelivery: false, homePickup: false,
  createdAt: "2026-12-20T10:00:00Z", updatedAt: "2026-12-20T10:00:00Z",
  createdBy: { id: "u1", name: "Laura" }, store: { id: "st1", name: "Matriz", contactEmail: null },
  references: { orderNumber: "1", partnerOrderNumber: null },
  origin: { name: "Ana", email: null, phone: "1", company: "", address: addr },
  destination: { name: "Luis", email: null, phone: "2", company: "", address: addr },
  financials: { tariff: money, totalBilled: money, totalPrice: money, partnerSale: null, payments: [], collection: null },
  shipment: null, packages: [],
  package: { dimensions: { length: 1, width: 1, height: 1, unit: "cm" }, weight: { value: 1, unit: "kg" }, boxId: null, ownership: "STORE", profile: null, photos: [] },
} as unknown as OrderListView;

const visits: string[] = [];
function Track() {
  const location = useLocation();
  visits.push(location.pathname + location.search + "#" + location.key);
  return null;
}

function Page() {
  const [open, setOpen] = useState(true);
  return <OrderDetailDialog order={order} open={open} onClose={() => setOpen(false)} />;
}

describe("Editar desde el detalle", () => {
  it("navega una sola vez a la edición, ya con el diálogo cerrado", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/orders"]}>
          <Track />
          <Routes>
            <Route path="/orders" element={<Page />} />
            <Route path="/orders/:id/edit" element={<div>pantalla de edición</div>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: /^Editar/ }));
    expect(await screen.findByText("pantalla de edición")).toBeInTheDocument();
    const editVisits = new Set(visits.filter((v) => v.startsWith("/orders/o1/edit")).map((v) => v.split("#")[1]));
    expect(editVisits.size).toBe(1);
  });
});
