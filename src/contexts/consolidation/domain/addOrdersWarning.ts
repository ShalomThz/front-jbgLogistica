import type { AddOrdersToConsolidationResponse } from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";

/** Los avisos de "agregar órdenes" en una sola frase, o `null` si no hay.
 * Son sólo avisos: las órdenes ya se agregaron. */
export function addOrdersWarning(
  response: Pick<
    AddOrdersToConsolidationResponse,
    "capacityWarning" | "countryWarningOrderIds"
  >,
): string | null {
  const warnings: string[] = [];
  if (response.capacityWarning) {
    warnings.push("el consolidado quedó por encima de su capacidad declarada");
  }
  const otherCountry = response.countryWarningOrderIds.length;
  if (otherCountry > 0) {
    warnings.push(
      otherCountry === 1
        ? "1 orden va a otro país"
        : `${otherCountry} órdenes van a otro país`,
    );
  }
  return warnings.length > 0 ? warnings.join("; ") : null;
}
