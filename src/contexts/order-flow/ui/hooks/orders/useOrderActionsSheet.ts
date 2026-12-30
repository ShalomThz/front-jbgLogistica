import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { orderQueryOptions } from "@contexts/sales/infrastructure/hooks/orders/useOrder";
import { ApiError } from "@contexts/shared/infrastructure/http/errors";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

/**
 * Qué orden muestra la hoja de acciones del celular, y si está abierta.
 *
 * La hoja no debe cortarse a media operación: con un filtro de pago o de
 * cobranza activo, registrar un abono o cambiar la cobranza desde la hoja saca
 * la orden de la lista. Por eso guarda una **foto** de la orden y, si deja de
 * estar en la lista, la sigue con la query del detalle (`["orders", id]`), que
 * los eventos de orden mantienen al día.
 *
 * Todo vive en estado y se ajusta durante el render, sin refs ni effects: así
 * lo pide `eslint-plugin-react-hooks` (`refs`, `set-state-in-effect`).
 */
export const useOrderActionsSheet = (orders: OrderListView[]) => {
  const [open, setOpen] = useState(false);
  const [snapshot, setSnapshot] = useState<OrderListView | null>(null);
  // Cuándo se abrió: una caché o un error de antes no cuentan para esta vez.
  const [openedAt, setOpenedAt] = useState(0);

  const fromList = snapshot
    ? orders.find((order) => order.id === snapshot.id)
    : undefined;
  // La foto sigue a la lista mientras la orden esté en ella. Compara por
  // referencia: la lista trae los mismos objetos de la caché entre renders; si
  // alguien la pasara recién mapeada en cada render, esto no terminaría nunca.
  if (fromList && fromList !== snapshot) setSnapshot(fromList);

  // Encendida solo con la hoja abierta y la orden fuera de la lista: cerrada
  // no pide nada, ni tras borrar la orden.
  const query = useQuery({
    ...orderQueryOptions(snapshot?.id ?? ""),
    enabled: open && !!snapshot && !fromList,
  });
  const fetched =
    query.data && query.dataUpdatedAt >= openedAt ? query.data : undefined;

  // Se cierra si la orden ya no existe (otro usuario la borró) o si no se pudo
  // leer ni una vez desde que se abrió. Un refetch que falla con datos ya
  // leídos no la cierra: un corte de red no debe tirar un abono a medias.
  // Con `open` en falso la query se apaga y no vuelve a abrirla un refetch.
  const errorNow = query.isError && query.errorUpdatedAt >= openedAt;
  const gone = query.error instanceof ApiError && query.error.status === 404;
  const failed = errorNow && (gone || !fetched);
  if (open && failed) setOpen(false);

  const openFor = (order: OrderListView) => {
    setSnapshot(order);
    setOpenedAt(Date.now());
    setOpen(true);
  };

  const close = () => setOpen(false);

  return {
    open,
    // Con la hoja cerrada la foto se queda: durante la animación de cierre la
    // hoja sigue teniendo qué mostrar.
    order: fromList ?? fetched ?? snapshot,
    openFor,
    close,
  };
};
