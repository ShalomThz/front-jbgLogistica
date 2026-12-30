import type { ReactNode } from "react";
import { ExternalLink, Loader2, MessageSquarePlus, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { TONE_OUTLINE, TONE_TEXT } from "@contexts/shared/domain/schemas/StatusTone";
import { CarrierLogo } from "@contexts/shared/ui/components/CarrierLogo";
import {
  VERIFICATION_CONFIG,
  VERIFICATION_OPTIONS,
  rastreoFor,
} from "./consolidatedOrderReviewConfig";
import {
  type ConsolidatedOrderDetailPrimitives,
  type ConsolidatedOrderVerificationStatus,
} from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";

/** Rastreo de la orden; tocarlo abre su línea de tiempo. Debajo, el aviso de
 * país, para leerlo sin buscarlo en la columna de destino. */
export function RastreoBadge({
  order,
  canOpen,
  opening,
  onOpen,
}: {
  order: ConsolidatedOrderDetailPrimitives;
  canOpen: boolean;
  opening: boolean;
  onOpen: () => void;
}) {
  const rastreo = rastreoFor(order);
  return (
    <div>
      <button
        type="button"
        title="Ver línea de tiempo de la orden"
        disabled={!canOpen || opening}
        onClick={onOpen}
        className={cn(
          "rounded-md transition-opacity",
          canOpen && "cursor-pointer hover:opacity-80 disabled:cursor-wait",
        )}
      >
        <Badge variant="outline" className={cn("gap-1", TONE_OUTLINE[rastreo.tone])}>
          {rastreo.label}
          {opening ? (
            <Loader2 className="size-3 animate-spin" />
          ) : (
            canOpen && <ExternalLink className="size-3" />
          )}
        </Badge>
      </button>
      {order.hasCountryMismatch && (
        <Badge
          variant="outline"
          className="mt-1 block w-fit border-status-attention/40 text-status-attention-fg"
        >
          Otro país
        </Badge>
      )}
    </div>
  );
}

/** Estado de la revisión: editable con permiso de verificar, si no una
 * etiqueta. La fecha es la de la verificación guardada y se oculta mientras
 * hay un cambio sin guardar. `touch`: alto de dedo, para el celular. */
export function VerificationControl({
  status,
  savedStatus,
  verifiedAt,
  canVerify,
  onChange,
  touch = false,
}: {
  status: ConsolidatedOrderVerificationStatus;
  savedStatus: ConsolidatedOrderVerificationStatus;
  verifiedAt: string | null;
  canVerify: boolean;
  onChange: (status: ConsolidatedOrderVerificationStatus) => void;
  touch?: boolean;
}) {
  const config = VERIFICATION_CONFIG[status];
  const Icon = config.icon;
  return (
    <div>
      {canVerify ? (
        <Select
          value={status}
          onValueChange={(v) => onChange(v as ConsolidatedOrderVerificationStatus)}
        >
          <SelectTrigger
            size="sm"
            aria-label="Verificación"
            className={cn(
              "min-w-32 text-xs shadow-none",
              touch && "w-full data-[size=sm]:h-11 text-sm",
              TONE_OUTLINE[config.tone],
            )}
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {VERIFICATION_OPTIONS.map((v) => {
              const { label, icon: OptionIcon, tone } = VERIFICATION_CONFIG[v];
              return (
                <SelectItem key={v} value={v} className={touch ? "min-h-11" : "text-xs"}>
                  <OptionIcon className={cn("size-3.5", TONE_TEXT[tone])} />
                  {label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      ) : (
        <Badge variant="outline" className={cn("gap-1", TONE_OUTLINE[config.tone])}>
          <Icon className="size-3" />
          {config.label}
        </Badge>
      )}
      {verifiedAt && status === savedStatus && (
        <p className="mt-1 text-xs text-muted-foreground">
          {new Date(verifiedAt).toLocaleString("es-MX", {
            dateStyle: "short",
            timeStyle: "short",
          })}
        </p>
      )}
    </div>
  );
}

interface VerifierOption {
  id: string;
  name: string;
}

/** Quién verificó. `former`: verificador ya guardado que perdió el permiso; se
 * conserva sólo en su orden. */
export function VerifierSelect({
  value,
  users,
  former,
  onChange,
  touch = false,
}: {
  value: string | null;
  users: VerifierOption[];
  former?: VerifierOption;
  onChange: (userId: string | null) => void;
  touch?: boolean;
}) {
  return (
    <Select value={value ?? "none"} onValueChange={(v) => onChange(v === "none" ? null : v)}>
      <SelectTrigger
        aria-label="Usuario verificador"
        className={cn(
          touch
            ? "w-full text-sm data-[size=default]:h-11"
            : "h-8 border-transparent bg-transparent text-xs shadow-none hover:border-input",
        )}
      >
        <SelectValue placeholder="Sin asignar" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none" className={cn(touch && "min-h-11")}>
          Sin asignar
        </SelectItem>
        {users.map((u) => (
          <SelectItem key={u.id} value={u.id} className={cn(touch && "min-h-11")}>
            {u.name}
          </SelectItem>
        ))}
        {former && (
          <SelectItem value={former.id} className={cn(touch && "min-h-11")}>
            {former.name}
          </SelectItem>
        )}
      </SelectContent>
    </Select>
  );
}

/** Comentario de la orden: sin permiso de revisar sólo se lee; con él, tocarlo
 * abre el diálogo para escribirlo. */
export function CommentControl({
  canReview,
  draft,
  savedComment,
  onEdit,
  touch = false,
}: {
  canReview: boolean;
  draft: string;
  savedComment: string | null;
  onEdit: () => void;
  touch?: boolean;
}) {
  if (!canReview) {
    return (
      <span className="text-xs break-words text-muted-foreground">{savedComment ?? "—"}</span>
    );
  }
  if (draft.trim()) {
    return (
      <button
        type="button"
        title="Editar comentario"
        onClick={onEdit}
        className={cn(
          "w-full cursor-text rounded-md px-2 py-1 text-left text-xs break-words transition-colors hover:bg-muted",
          touch ? "min-h-11 border" : "line-clamp-2",
        )}
      >
        {draft}
      </button>
    );
  }
  return (
    <button
      type="button"
      className={cn(
        "inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline",
        touch && "min-h-11",
      )}
      onClick={onEdit}
    >
      <MessageSquarePlus className="size-3.5" />
      Agregar comentario
    </button>
  );
}

/** Una orden del consolidado en el celular: lo que en escritorio son doce
 * columnas, apilado, con la revisión debajo a tamaño de dedo. Tocar la
 * tarjeta abre el detalle de la orden, como la fila de la tabla. */
export function ConsolidatedOrderCard({
  order: o,
  rastreo,
  review,
  onOpen,
  onRemove,
}: {
  order: ConsolidatedOrderDetailPrimitives;
  rastreo: ReactNode;
  review: ReactNode;
  onOpen?: () => void;
  onRemove?: () => void;
}) {
  return (
    <div
      className={cn(
        "space-y-3 rounded-lg border bg-card p-3 shadow-xs",
        onOpen && "cursor-pointer active:bg-muted/40",
      )}
      onClick={onOpen}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="font-mono text-sm font-semibold">
            {o.orderNumber ?? "—"}
          </Badge>
          {o.partnerOrderNumber && (
            <Badge variant="secondary" className="font-mono text-sm font-semibold">
              {o.partnerOrderNumber}
            </Badge>
          )}
        </div>
        <div className="flex shrink-0 items-start gap-2" onClick={(e) => e.stopPropagation()}>
          {rastreo}
          {onRemove && (
            <Button
              size="icon"
              variant="outline"
              className="size-11 text-destructive hover:bg-destructive/10"
              aria-label={`Quitar la orden ${o.orderNumber ?? o.orderId} del consolidado`}
              onClick={onRemove}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>

      <div className="space-y-1 text-sm">
        <p className="font-medium break-words">{o.client?.name ?? "—"}</p>
        <p className="text-xs text-muted-foreground">
          {o.destination ? `${o.destination.city}, ${o.destination.country}` : "—"}
        </p>
        <div className="flex items-center gap-2 pt-1">
          <CarrierLogo name={o.carrierName} className="size-8 shrink-0 rounded object-contain" />
          <div className="min-w-0 text-xs">
            <p className="font-medium">{o.carrierName ?? "—"}</p>
            <p className="break-all text-muted-foreground">
              {o.trackingNumber ?? "No. de guía no disponible"}
            </p>
          </div>
        </div>
        {o.store && (
          <p className="text-xs text-muted-foreground">
            {o.store.name} · {o.store.type === "PARTNER" ? "Agencia" : "JBG"}
          </p>
        )}
      </div>

      <dl className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">Peso</dt>
          <dd className="font-medium">{o.totalWeightKg.toFixed(1)} kg</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Pies lineales</dt>
          <dd className="font-medium">{o.linearFeet.toFixed(1)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Sección</dt>
          <dd className="font-medium">{o.section ?? "—"}</dd>
        </div>
      </dl>

      <div className="space-y-2 border-t pt-3" onClick={(e) => e.stopPropagation()}>
        {review}
      </div>
    </div>
  );
}
