import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import type {
  ConsolidatedOrderDetailPrimitives,
  ConsolidationListItem,
  ConsolidationPrimitives,
} from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";

const { infinite } = vi.hoisted(() => ({ infinite: vi.fn() }));
vi.mock("@contexts/consolidation/infrastructure/hooks/useInfiniteConsolidations", () => ({
  useInfiniteConsolidations: infinite,
}));

import { ConsolidationCard } from "@contexts/consolidation/ui/components/ConsolidationCard";
import { ConsolidatedOrderCard } from "@contexts/consolidation/ui/components/ConsolidatedOrderReview";
import { DepartureCalendar } from "@contexts/consolidation/ui/components/DepartureCalendar";

const loc = (label: string, country: string) => ({ label, country, geolocation: null });

function consolidation(id: string, folio: string, plannedDepartureAt: string | null): ConsolidationPrimitives {
  return {
    id,
    folio,
    stage: "CARGANDO",
    origin: loc("Guadalajara", "MX"),
    destination: loc("Los Ángeles", "US"),
    trailerId: null,
    driverId: null,
    capacityLinearFeet: 53,
    linearFeetDivisor: 1728,
    orders: [],
    evidencePhotos: [],
    plannedDepartureAt,
    plannedArrivalAt: null,
    sealed: null,
    version: 1,
    createdAt: "2026-12-01T10:00:00.000Z",
    updatedAt: "2026-12-01T10:00:00.000Z",
  };
}

const item = (c: ConsolidationPrimitives): ConsolidationListItem => ({
  consolidation: c,
  driver: null,
  totalLinearFeet: 10,
  isOverCapacity: false,
});

describe("tarjeta de consolidado del celular", () => {
  it("tocarla abre el consolidado; eliminar desde su menú no lo abre", async () => {
    const onOpen = vi.fn();
    const onDelete = vi.fn();
    render(
      <ConsolidationCard
        item={item(consolidation("c1", "12-18-2026", null))}
        countryNames={{}}
        createdLabel="01 dic 2026"
        onOpen={onOpen}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(screen.getByText("12-18-2026"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    const trigger = screen.getByRole("button", { name: "Acciones del consolidado 12-18-2026" });
    fireEvent.pointerDown(trigger, { button: 0, pointerType: "mouse" });
    fireEvent.click(await screen.findByRole("menuitem", { name: /Eliminar/ }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("sin permiso o fuera de etapa no muestra el menú", () => {
    render(
      <ConsolidationCard
        item={item(consolidation("c1", "12-18-2026", null))}
        countryNames={{}}
        createdLabel="01 dic 2026"
      />,
    );
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

const order = {
  orderId: "o1",
  linearFeet: 4.5,
  section: "A-2",
  comment: null,
  verifiedByUserId: null,
  verificationStatus: "PENDING",
  verifiedAt: null,
  addedAt: "2026-12-01T10:00:00.000Z",
  orderNumber: "32871",
  partnerOrderNumber: null,
  totalWeightKg: 120,
  orderStatus: "COMPLETED",
  shipmentStage: null,
  shipmentStatus: null,
  hasShipmentIncident: false,
  carrierType: null,
  client: { id: "c1", name: "María López", customerNumber: 1 },
  destination: { city: "Los Ángeles", country: "US" },
  hasCountryMismatch: false,
  carrierName: null,
  trackingNumber: null,
  store: null,
} as ConsolidatedOrderDetailPrimitives;

describe("tarjeta de orden del consolidado en el celular", () => {
  it("tocarla abre la orden; quitar y los controles de revisión no", () => {
    const onOpen = vi.fn();
    const onRemove = vi.fn();
    const onReview = vi.fn();
    render(
      <ConsolidatedOrderCard
        order={order}
        rastreo={<span>rastreo</span>}
        review={<button onClick={onReview}>revisar</button>}
        onOpen={onOpen}
        onRemove={onRemove}
      />,
    );
    fireEvent.click(screen.getByText("María López"));
    expect(onOpen).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Quitar la orden 32871 del consolidado" }));
    fireEvent.click(screen.getByRole("button", { name: "revisar" }));
    fireEvent.click(screen.getByText("rastreo"));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onReview).toHaveBeenCalledTimes(1);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("sin permiso de cambiar órdenes no ofrece quitar", () => {
    render(<ConsolidatedOrderCard order={order} rastreo={null} review={null} />);
    expect(screen.queryByRole("button", { name: /Quitar/ })).not.toBeInTheDocument();
  });
});

describe("calendario de salidas en el celular", () => {
  it("lista sólo los días del mes con salidas, aunque la cuadrícula traiga días vecinos", () => {
    const page = (consolidations: ConsolidationPrimitives[]) => ({
      consolidations: consolidations.map(item),
      total: consolidations.length,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isFetchNextPageError: false,
      refetch: vi.fn(),
      error: null,
    });
    infinite.mockImplementation(({ filters }: { filters: { filterOperator: string }[] }) =>
      filters.some((f) => f.filterOperator === "IS_NULL")
        ? page([])
        : page([
            consolidation("c1", "DIC-30", "2026-12-30T18:00:00.000Z"),
            // Lunes 30 de noviembre: aparece en la cuadrícula de diciembre.
            consolidation("c2", "NOV-30", "2026-11-30T18:00:00.000Z"),
          ]),
    );
    const { container } = render(
      <MemoryRouter>
        <DepartureCalendar
          country="all"
          canView
          month={new Date(2026, 11, 1)}
          onMonthChange={vi.fn()}
        />
      </MemoryRouter>,
    );
    const agenda = container.querySelector(".md\\:hidden") as HTMLElement;
    expect(within(agenda).getByText("DIC-30")).toBeInTheDocument();
    expect(within(agenda).getByText(/miércoles 30 de diciembre/)).toBeInTheDocument();
    expect(within(agenda).queryByText("NOV-30")).not.toBeInTheDocument();
  });
});
