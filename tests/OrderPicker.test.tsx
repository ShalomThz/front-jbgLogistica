import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OrderPicker, type SelectedOrder } from "@contexts/consolidation/ui/components/OrderPicker";

const { find } = vi.hoisted(() => ({ find: vi.fn() }));
vi.mock("@contexts/sales/infrastructure/services/orders/orderRepository", () => ({ orderRepository: { find } }));
vi.mock("@contexts/consolidation/ui/components/TruckVisual", () => ({ TruckVisual: () => null }));
vi.mock("@contexts/shared/infrastructure/hooks/useDebouncedValue", () => ({ useDebouncedValue: (value: string) => value }));
// Con los grupos de datos de la orden, sin estos permisos el picker no pinta
// cliente ni referencias.
vi.mock("@contexts/iam/infrastructure/hooks/auth/useAuth", () => ({
  useAuth: () => ({
    user: {
      role: {
        permissions: [
          "CAN_VIEW_ORDER_CUSTOMER_DATA",
          "CAN_VIEW_ORDER_CREATOR",
          "CAN_VIEW_ORDER_REFERENCES",
        ],
      },
    },
  }),
}));

function order(id: string, country = "MX") {
  return {
    id, consolidationId: null,
    destination: { name: `Cliente ${id}`, company: "", address: { city: "Puebla", country } },
    store: { name: "Tienda" },
    references: { orderNumber: `JBG-${id}`, partnerOrderNumber: null },
    package: { dimensions: { height: 10, width: 10, length: 10 } },
  };
}
function page(ids: string[], offset = 0, hasMore = false) {
  return { data: ids.map((id) => order(id)), pagination: { total: hasMore ? 300 : offset + ids.length, limit: 50, offset, hasMore } };
}
function Picker({ country }: { country?: string }) {
  const [selected, onChange] = useState<SelectedOrder[]>([]);
  return <OrderPicker selected={selected} onChange={onChange} capacityLinearFeet={53} consolidationCountry={country} />;
}
function mount(country?: string) {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><Picker country={country} /></QueryClientProvider>);
}
const BASE_FILTERS = [
  { field: "consolidationId", filterOperator: "IS_NULL", value: null },
  { field: "status", filterOperator: "=", value: "COMPLETED" },
];
beforeEach(() => {
  find.mockReset();
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() });
});
describe("OrderPicker", () => {
  it("carga páginas adicionales y mantiene las órdenes anteriores", async () => {
    find.mockResolvedValueOnce(page(["1"], 0, true)).mockResolvedValueOnce(page(["2"], 1));
    mount();
    fireEvent.click(await screen.findByRole("button", { name: "Cargar más órdenes" }));
    expect(await screen.findByText("Cliente 2")).toBeInTheDocument();
    expect(screen.getByText("Cliente 1")).toBeInTheDocument();
    expect(find.mock.calls[1][0]).toMatchObject({ limit: 50, offset: 1 });
    expect(screen.queryByRole("button", { name: "Cargar más órdenes" })).not.toBeInTheDocument();
  });
  it("busca en el back desde cero y conserva la selección con su referencia", async () => {
    find.mockImplementation((request) => Promise.resolve(request.search ? page(["999"]) : page(["1"], 0, true)));
    mount();
    fireEvent.click(await screen.findByText("Cliente 1"));
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "JBG-999" } });
    expect(await screen.findByText("Cliente 999")).toBeInTheDocument();
    expect(screen.queryByText("Cliente 1")).not.toBeInTheDocument();
    expect(screen.getByText("JBG-1")).toBeInTheDocument();
    expect(screen.getByText("1 orden seleccionada")).toBeInTheDocument();
    await waitFor(() => expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
      search: "JBG-999", offset: 0,
      filters: BASE_FILTERS,
    })));
  });
  it("con país filtra por el destino y el interruptor muestra los demás", async () => {
    find.mockImplementation((request) =>
      Promise.resolve(
        request.filters.length > 2
          ? page(["1"])
          : { data: [order("1"), order("2", "GT")], pagination: { total: 2, limit: 50, offset: 0, hasMore: false } },
      ),
    );
    mount("MX");
    expect(await screen.findByText("Cliente 1")).toBeInTheDocument();
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({
      filters: [...BASE_FILTERS, { field: "destination.address.country", filterOperator: "=", value: "MX" }],
    }));
    expect(screen.getByText(/Consolidado con destino/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("checkbox", { name: "Mostrar órdenes con diferente país destino" }),
    );
    expect(await screen.findByText("Cliente 2")).toBeInTheDocument();
    expect(find).toHaveBeenLastCalledWith(expect.objectContaining({ filters: BASE_FILTERS }));
    // Sin catálogo de nombres cargado se muestra el código.
    expect(
      screen.getByTitle("Esta orden va a GT; el consolidado va a MX."),
    ).toHaveTextContent("GT · otro país");
  });
});
