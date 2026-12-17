import { describe, expect, it } from "vitest";
import { applyWarehouseFilters } from "@contexts/warehouse/ui/hooks/useWarehouseFilters";
import type { PackageListViewPrimitives } from "@contexts/warehouse/domain/WarehousePackageSchema";

const pkg = (id: string, customer: string, createdAt: string) =>
  ({ id, status: "WAREHOUSE", customer: { name: customer }, createdAt }) as unknown as PackageListViewPrimitives;

const packages = [
  pkg("1", "Zoe", "2026-01-03"),
  pkg("2", "Álvaro", "2026-01-01"),
  pkg("3", "Bruno", "2026-01-02"),
];
const ids = (nameSort: "none" | "asc" | "desc", dateSort: "none" | "asc" | "desc") =>
  applyWarehouseFilters(packages, { statusFilter: "all", nameSort, dateSort }).map((p) => p.id);

describe("applyWarehouseFilters", () => {
  it("ordena por cliente, con acentos", () => {
    expect(ids("asc", "none")).toEqual(["2", "3", "1"]);
    expect(ids("desc", "none")).toEqual(["1", "3", "2"]);
  });

  it("conserva el orden por fecha y no modifica la lista original", () => {
    expect(ids("none", "desc")).toEqual(["1", "3", "2"]);
    expect(ids("none", "asc")).toEqual(["2", "3", "1"]);
    expect(packages.map((p) => p.id)).toEqual(["1", "2", "3"]);
  });
});
