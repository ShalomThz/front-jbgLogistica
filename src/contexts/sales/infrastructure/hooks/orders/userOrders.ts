import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@contexts/iam/infrastructure/hooks/auth/useAuth";
import { orderPolicies } from "@contexts/shared/domain/policies/order.policy";
import type { Direction, Filter } from "@contexts/shared/domain/services/CreateCriteriaSchema";
import type { AddPaymentRequest } from "../../../application/order/AddPaymentRequest";
import type { AddPaymentNoteRequest } from "../../../application/order/AddPaymentNoteRequest";
import type { ChangeCollectionStatusRequest } from "../../../application/order/ChangeCollectionStatusRequest";
import type { CreateHQOrderRequest } from "../../../application/order/CreateHQOrderRequest";
import type { CreatePartnerOrderRequest } from "../../../application/order/CreatePartnerOrderRequest";
import type { EditOrderRequest } from "../../../application/order/EditOrderRequest";
import type { FindOrdersResponse } from "../../../application/order/FindOrderResponse";
import { orderRepository } from "../../services/orders/orderRepository";

const ORDERS_QUERY_KEY = ["orders"];

interface UseOrdersOptions {
  page?: number;
  limit?: number;
  enabled?: boolean;
  filters?: Filter[];
  search?: string;
  /** Buscador dedicado por número de orden: igualdad estricta en el back,
   * independiente de `search` (texto libre). */
  orderNumber?: string;
  order?: { field: string; direction: Direction };
  /** Skip the automatic own-store filter (CAN_LIST_ALL_ORDERS). Callers that
   * scope by a different permission — e.g. the route builder — inject their
   * own store filter and opt out of this one. */
  disableStoreScope?: boolean;
}

export const useOrders = ({
  page = 1,
  limit,
  enabled = true,
  filters = [],
  search,
  orderNumber,
  order,
  disableStoreScope = false,
}: UseOrdersOptions = {}) => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const offset = limit !== undefined ? (page - 1) * limit : undefined;

  const effectiveFilters: Filter[] =
    !disableStoreScope && user && !orderPolicies.listAll(user)
      ? [...filters, { field: "store.id", filterOperator: "=", value: user.store.id }]
      : filters;

  const { data, isLoading, error, refetch } = useQuery<FindOrdersResponse>({
    queryKey: [
      ...ORDERS_QUERY_KEY,
      {
        page,
        limit,
        search,
        orderNumber,
        filters: effectiveFilters,
        order,
        storeId: user?.store.id,
      },
    ],
    queryFn: () =>
      orderRepository.find({
        filters: effectiveFilters,
        search,
        orderNumber,
        order,
        limit,
        offset,
      }),
    enabled,
    placeholderData: keepPreviousData,
  });

  const orders = data?.data ?? [];
  const pagination = data?.pagination ?? null;
  const totalPages =
    pagination && limit ? Math.ceil(pagination.total / limit) : 1;

  const createHQMutation = useMutation({
    mutationFn: (data: CreateHQOrderRequest) => orderRepository.createHQ(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const createPartnerMutation = useMutation({
    mutationFn: (data: CreatePartnerOrderRequest) =>
      orderRepository.createPartner(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: EditOrderRequest }) =>
      orderRepository.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => orderRepository.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const addPaymentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddPaymentRequest }) =>
      orderRepository.addPayment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const addPaymentNoteMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddPaymentNoteRequest }) =>
      orderRepository.addPaymentNote(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const changeCollectionStatusMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ChangeCollectionStatusRequest }) =>
      orderRepository.changeCollectionStatus(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const removePaymentMutation = useMutation({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
      orderRepository.removePayment(id, paymentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const clearPaymentsMutation = useMutation({
    mutationFn: (id: string) => orderRepository.clearPayments(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  // El libro del socio con su cliente. Invalida las mismas claves: la venta vive
  // dentro de `financials`, así que se relee la orden entera.
  const addPartnerSalePaymentMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: AddPaymentRequest }) =>
      orderRepository.addPartnerSalePayment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  const removePartnerSalePaymentMutation = useMutation({
    mutationFn: ({ id, paymentId }: { id: string; paymentId: string }) =>
      orderRepository.removePartnerSalePayment(id, paymentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY });
    },
  });

  return {
    orders,
    pagination,
    totalPages,
    isLoading,
    error: error?.message ?? null,
    refetch,

    createHQOrder: async (data: CreateHQOrderRequest) =>
      await createHQMutation.mutateAsync(data),
    createPartnerOrder: async (data: CreatePartnerOrderRequest) =>
      await createPartnerMutation.mutateAsync(data),
    updateOrder: async (id: string, data: EditOrderRequest) =>
      await updateMutation.mutateAsync({ id, data }),
    deleteOrder: async (id: string) =>
      await deleteMutation.mutateAsync(id),
    isDeleting: deleteMutation.isPending,

    addPayment: async (id: string, data: AddPaymentRequest) =>
      await addPaymentMutation.mutateAsync({ id, data }),
    removePayment: async (id: string, paymentId: string) =>
      await removePaymentMutation.mutateAsync({ id, paymentId }),
    clearPayments: async (id: string) =>
      await clearPaymentsMutation.mutateAsync(id),
    addPaymentNote: async (id: string, data: AddPaymentNoteRequest) =>
      await addPaymentNoteMutation.mutateAsync({ id, data }),
    changeCollectionStatus: async (id: string, data: ChangeCollectionStatusRequest) =>
      await changeCollectionStatusMutation.mutateAsync({ id, data }),
    isChangingCollectionStatus: changeCollectionStatusMutation.isPending,
    // La nota comparte el flag: mientras se guarda se bloquean las demás
    // acciones del libro, porque dos escrituras a la vez pisan una a la otra.
    isSavingPayment:
      addPaymentNoteMutation.isPending ||
      addPaymentMutation.isPending ||
      removePaymentMutation.isPending ||
      clearPaymentsMutation.isPending,

    addPartnerSalePayment: async (id: string, data: AddPaymentRequest) =>
      await addPartnerSalePaymentMutation.mutateAsync({ id, data }),
    removePartnerSalePayment: async (id: string, paymentId: string) =>
      await removePartnerSalePaymentMutation.mutateAsync({ id, paymentId }),
    isSavingPartnerSalePayment:
      addPartnerSalePaymentMutation.isPending ||
      removePartnerSalePaymentMutation.isPending,

    isCreating:
      createHQMutation.isPending ||
      createPartnerMutation.isPending ||
      updateMutation.isPending,
    createError:
      createHQMutation.error?.message ??
      createPartnerMutation.error?.message ??
      updateMutation.error?.message ??
      null,
  };
};
