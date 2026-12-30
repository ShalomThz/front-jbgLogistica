import { TriangleAlert } from "lucide-react";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { TONE_TEXT } from "@contexts/shared/domain/schemas/StatusTone";
import { countVerification } from "@contexts/consolidation/domain/countVerification";
import {
  VERIFICATION_TONE,
  type ConsolidatedOrderVerificationStatus,
} from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";
import { VerificationBar } from "./VerificationBar";

/** Pies lineales cargados contra la capacidad del tráiler, con su barra. La
 * usan la tabla del listado y su tarjeta del celular. */
export function CapacityMeter({
  totalLinearFeet,
  capacityLinearFeet,
  isOverCapacity,
}: {
  totalLinearFeet: number;
  capacityLinearFeet: number;
  isOverCapacity: boolean;
}) {
  const pct = Math.min(100, Math.round((totalLinearFeet / capacityLinearFeet) * 100));
  return (
    <div>
      <p
        className={cn(
          "text-xs",
          isOverCapacity ? "font-medium text-destructive" : "text-muted-foreground",
        )}
      >
        {totalLinearFeet.toFixed(1)} / {capacityLinearFeet} ft · {pct}%
      </p>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn("h-full rounded-full", isOverCapacity ? "bg-destructive" : "bg-primary")}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** Avance de la verificación de las órdenes, con las alertas aparte. */
export function VerificationMeter({
  orders,
}: {
  orders: { verificationStatus: ConsolidatedOrderVerificationStatus }[];
}) {
  const verification = countVerification(orders);
  if (verification.total === 0) {
    return <p className="text-xs text-muted-foreground">Sin órdenes</p>;
  }
  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {verification.reviewed} / {verification.total} · {verification.reviewedPct}%
        {verification.alert > 0 && (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 font-medium",
              TONE_TEXT[VERIFICATION_TONE.ALERT],
            )}
          >
            <TriangleAlert className="size-3" />
            {verification.alert}
          </span>
        )}
      </p>
      <VerificationBar count={verification} className="mt-1 h-1.5" />
    </div>
  );
}
