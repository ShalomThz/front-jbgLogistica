import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ShipmentPrimitives } from "@contexts/shipping/domain/schemas/shipment/Shipment";

const { getLabel, toastError } = vi.hoisted(() => ({ getLabel: vi.fn(), toastError: vi.fn() }));
vi.mock("@contexts/shipping/infrastructure/services/shipments/shipmentRepository", () => ({
  shipmentRepository: { getLabel },
}));
vi.mock("sonner", () => ({ toast: { error: toastError } }));

import { downloadLabel, printLabel } from "@contexts/shipping/ui/labels/labelOptions";

const shipment = (documentUrl = "https://carrier.example/label.pdf") =>
  ({ id: "s1", label: { documentUrl } }) as unknown as ShipmentPrimitives;

function fakeWindow() {
  return {
    opener: {} as unknown,
    close: vi.fn(),
    print: vi.fn(),
    addEventListener: vi.fn(),
    location: { replace: vi.fn() },
  };
}

let popup: ReturnType<typeof fakeWindow>;

beforeEach(() => {
  popup = fakeWindow();
  getLabel.mockReset();
  toastError.mockReset();
  vi.spyOn(window, "open").mockImplementation(() => popup as unknown as Window);
  URL.createObjectURL = vi.fn(() => "blob:label");
  URL.revokeObjectURL = vi.fn();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("printLabel", () => {
  it("abre la ventana antes de pedir la etiqueta, dentro del click", async () => {
    let resolve!: (blob: Blob) => void;
    getLabel.mockReturnValue(new Promise<Blob>((r) => (resolve = r)));
    const done = printLabel(shipment(), { kind: "render", variant: "cargo" });
    expect(window.open).toHaveBeenCalledWith("", "_blank");
    resolve(new Blob());
    await done;
    expect(popup.location.replace).toHaveBeenCalledWith("blob:label");
    expect(popup.addEventListener).toHaveBeenCalledWith("load", expect.any(Function));
  });

  it("libera la etiqueta con retraso", async () => {
    getLabel.mockResolvedValue(new Blob());
    await printLabel(shipment(), { kind: "render", variant: "cargo" });
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:label");
  });

  it("si el navegador bloquea la ventana avisa y no pide nada", async () => {
    vi.mocked(window.open).mockReturnValue(null);
    await printLabel(shipment(), { kind: "render", variant: "cargo" });
    expect(toastError).toHaveBeenCalled();
    expect(getLabel).not.toHaveBeenCalled();
  });

  it("si falla la descarga cierra la ventana y avisa", async () => {
    getLabel.mockRejectedValue(new Error("boom"));
    await printLabel(shipment(), { kind: "render", variant: "cargo" });
    expect(popup.close).toHaveBeenCalled();
    expect(toastError).toHaveBeenCalled();
  });

  it("la guía del transportista se abre en su dominio, sin imprimir desde aquí", async () => {
    await printLabel(shipment(), { kind: "carrier" });
    expect(popup.opener).toBeNull();
    expect(popup.location.replace).toHaveBeenCalledWith("https://carrier.example/label.pdf");
    expect(popup.print).not.toHaveBeenCalled();
    expect(popup.addEventListener).not.toHaveBeenCalled();
  });

  it("sin documento del transportista no abre una ventana en blanco", async () => {
    await printLabel(shipment(""), { kind: "carrier" });
    expect(window.open).not.toHaveBeenCalled();
  });
});

describe("downloadLabel", () => {
  it("libera la etiqueta con retraso, después de iniciar la descarga", async () => {
    getLabel.mockResolvedValue(new Blob());
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    await downloadLabel(shipment(), { kind: "render", variant: "cargo" }, "etiqueta.pdf");
    expect(click).toHaveBeenCalled();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:label");
  });

  it("si falla avisa en vez de dejar la promesa rechazada", async () => {
    getLabel.mockRejectedValue(new Error("boom"));
    await expect(
      downloadLabel(shipment(), { kind: "render", variant: "cargo" }, "etiqueta.pdf"),
    ).resolves.toBeUndefined();
    expect(toastError).toHaveBeenCalled();
  });
});
