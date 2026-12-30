import { useAuth } from "@contexts/iam/infrastructure/hooks/auth/useAuth";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import {
  buildOrderActions,
  canSendInvoiceEmail,
  orderLabelOptions,
  type OrderAction,
  type OrderActionHandlers,
  type OrderActionLoading,
} from "../../components/order/orderActions";

export interface UseOrderActionsInput extends OrderActionHandlers, OrderActionLoading {
  order: OrderListView;
  canEdit: boolean;
  canEditHQ: boolean;
  canDelete: boolean;
}

/** Las acciones de la orden para el usuario actual: lo que el menú de la tabla
 * y la hoja del celular dibujan. */
export const useOrderActions = ({
  order,
  canEdit,
  canEditHQ,
  canDelete,
  downloadingLabel,
  downloadingInvoice,
  sendingInvoiceOrderId,
  ...handlers
}: UseOrderActionsInput): OrderAction[] => {
  const { user } = useAuth();
  return buildOrderActions({
    order,
    labelOptions: user ? orderLabelOptions(order, user) : [],
    canEdit,
    canEditHQ,
    canDelete,
    canSendEmail: user ? canSendInvoiceEmail(order, user) : false,
    loading: { downloadingLabel, downloadingInvoice, sendingInvoiceOrderId },
    handlers,
  });
};
