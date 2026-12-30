import {
  ORDER_MILESTONES,
  orderProgress,
} from "@contexts/order-flow/domain/services/orderProgress";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { COLLECTION_HINT } from "@contexts/shared/domain/schemas/CollectionStatus";
import { TONE_TEXT } from "@contexts/shared/domain/schemas/StatusTone";
import {
  Button,
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { Check, Circle, Loader2, Phone } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import {
  useOrderActions,
  type UseOrderActionsInput,
} from "../../../hooks/orders/useOrderActions";
import { groupOrderActions, orderReferenceLabel } from "../orderActions";
import { OrderCollectionControl } from "./OrderCollectionControl";
import { OrderPaymentControl } from "./OrderPaymentControl";
import type { OrderDataAccess } from "./orderTableColumns";

type ActionsInput = Omit<
  UseOrderActionsInput,
  "order" | "canEdit" | "canDelete"
> & {
  canEdit: (order: OrderListView) => boolean;
  canDelete: (order: OrderListView) => boolean;
};

interface OrderActionsSheetProps extends ActionsInput {
  open: boolean;
  order: OrderListView | null;
  access: OrderDataAccess;
  onClose: () => void;
}

/**
 * Lo que en escritorio está en el menú `⋯`, en las columnas de Pago y Cobranza
 * y en los tooltips, juntado en una hoja que sale desde abajo en el celular.
 *
 * Es una sola para toda la lista, fuera de las tarjetas: los eventos de React
 * suben por el árbol aunque la hoja se dibuje en un portal, y dentro de una
 * tarjeta cada toque abriría también el detalle.
 */
export const OrderActionsSheet = ({
  open,
  order,
  onClose,
  ...rest
}: OrderActionsSheetProps) => (
  <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
    <SheetContent
      side="bottom"
      showCloseButton={false}
      // Al cerrar, el foco no vuelve al `⋯`: puede quedar detrás del diálogo
      // que abrió la acción (eliminar, enviar por correo).
      onCloseAutoFocus={(event) => event.preventDefault()}
      className="max-h-[85dvh] gap-0 rounded-t-2xl p-0"
    >
      {order && <SheetBody order={order} onClose={onClose} {...rest} />}
    </SheetContent>
  </Sheet>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2 border-t px-4 py-3">
    <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
      {title}
    </h3>
    {children}
  </section>
);

const SheetBody = ({
  order,
  onClose,
  access,
  canEdit,
  canDelete,
  ...actionsInput
}: Omit<OrderActionsSheetProps, "open" | "order"> & { order: OrderListView }) => {
  const groups = groupOrderActions(
    useOrderActions({
      ...actionsInput,
      order,
      canEdit: canEdit(order),
      canDelete: canDelete(order),
    }),
  );
  const reference = orderReferenceLabel(order.references);
  const progress = orderProgress(order);
  const { address } = order.destination;

  return (
    <>
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <div className="min-w-0 flex-1">
          <SheetTitle className="truncate">
            {reference || (
              <span className="font-mono text-sm text-muted-foreground">{order.id}</span>
            )}
          </SheetTitle>
          <SheetDescription className="truncate">
            {order.origin.name} → {order.destination.name}
          </SheetDescription>
          <div className="break-all text-xs text-muted-foreground">
            {order.shipment?.provider?.providerName ?? "Sin paquetería"}
            {order.shipment?.label?.trackingNumber &&
              ` · Guía ${order.shipment.label.trackingNumber}`}
          </div>
        </div>
        <SheetClose asChild>
          <Button variant="outline" className="h-11 shrink-0">
            Cerrar
          </Button>
        </SheetClose>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-4">
        {groups.length > 0 && (
          <div className="space-y-1 px-3 pb-3">
            {groups.map((group, index) => (
              <Fragment key={group[0].group}>
                {index > 0 && <div className="mx-1 my-2 h-px bg-border" />}
                {group.map((action) => {
                  const Icon = action.loading ? Loader2 : action.icon;
                  return (
                    <button
                      key={action.id}
                      type="button"
                      disabled={action.disabled}
                      onClick={() => {
                        // En el mismo toque: la ventana de impresión se abre
                        // ahí, y un diálogo de la página no se apila sobre la hoja.
                        if (action.closesSheet) onClose();
                        action.onSelect();
                      }}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm font-medium active:bg-accent disabled:cursor-not-allowed",
                        action.disabled && !action.loading && "opacity-60",
                        action.sheetClassName,
                      )}
                    >
                      <Icon
                        className={cn("size-5 shrink-0", action.loading && "animate-spin")}
                      />
                      <span className="min-w-0">
                        {action.label}
                        {action.disabledReason && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            {action.disabledReason}
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </Fragment>
            ))}
          </div>
        )}

        <Section title="Cobro">
          <div className="flex flex-wrap items-start gap-4">
            <div className="space-y-1">
              <div className="text-xs text-muted-foreground">Pago JBG</div>
              <OrderPaymentControl order={order} canEdit={canEdit(order)} />
            </div>
            {access.collection && (
              <div className="space-y-1">
                <div className="text-xs text-muted-foreground">Cobranza</div>
                <OrderCollectionControl
                  order={order}
                  canEdit={actionsInput.canEditHQ}
                  exactDate
                />
              </div>
            )}
          </div>
          {access.collection && (
            <p className="text-xs text-muted-foreground">{COLLECTION_HINT}</p>
          )}
        </Section>

        <Section title="Avance">
          <ol className="space-y-1 text-sm">
            {ORDER_MILESTONES.map((milestone, index) => (
              <li key={milestone} className="flex items-center gap-2">
                {index < progress.reached ? (
                  <Check className={cn("size-4", TONE_TEXT.done)} aria-label="Hecho" />
                ) : (
                  <Circle className="size-4 text-muted-foreground" aria-label="Pendiente" />
                )}
                <span className={cn(index >= progress.reached && "text-muted-foreground")}>
                  {milestone}
                </span>
              </li>
            ))}
          </ol>
          {progress.hint && (
            <p className="text-xs text-muted-foreground">{progress.hint}</p>
          )}
        </Section>

        <Section title="Contactos y entrega">
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: "Cliente", profile: order.origin },
              { label: "Destinatario", profile: order.destination },
            ].map(({ label, profile }) => (
              <div key={label} className="min-w-0">
                <div className="text-xs text-muted-foreground">{label}</div>
                <div className="break-words font-medium">{profile.name}</div>
                {profile.phone && (
                  <a
                    href={`tel:${profile.phone}`}
                    className="inline-flex min-h-11 items-center gap-1.5 text-primary"
                  >
                    <Phone className="size-4" />
                    {profile.phone}
                  </a>
                )}
              </div>
            ))}
          </div>
          <div className="text-sm">
            <div className="text-xs text-muted-foreground">Dirección de entrega</div>
            <div>{address.address1}</div>
            {address.address2 && <div>{address.address2}</div>}
            <div>
              {address.city}, {address.province} {address.zip}
            </div>
            <div>{address.country}</div>
            {address.reference && (
              <div className="pt-1 text-xs italic text-muted-foreground">
                Ref: {address.reference}
              </div>
            )}
          </div>
        </Section>
      </div>
    </>
  );
};
