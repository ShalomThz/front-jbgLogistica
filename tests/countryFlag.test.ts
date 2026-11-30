import { describe, expect, it } from "vitest";
import { countryFlag } from "@contexts/shared/domain/countryFlag";

describe("countryFlag", () => {
  it("convierte el código ISO en su bandera", () => {
    expect(countryFlag("MX")).toBe("🇲🇽");
    expect(countryFlag("gt")).toBe("🇬🇹");
  });

  it("devuelve vacío si el código no tiene 2 letras", () => {
    expect(countryFlag("")).toBe("");
    expect(countryFlag("MEX")).toBe("");
    expect(countryFlag("1A")).toBe("");
  });
});
