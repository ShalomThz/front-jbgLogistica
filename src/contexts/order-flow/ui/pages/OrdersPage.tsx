import { useEffect, useMemo, useState, useTransition } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageLoader } from "@contexts/shared/ui/components/PageLoader";
import { parseApiError } from "@contexts/shared/infrastructure/http/errors";
import { toast } from "sonner";
import { Building2, ChevronLeft, ChevronRight, Handshake, Plus, RefreshCw } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@contexts/shared/shadcn";
import type { OrderListView } from "@contexts/sales/domain/schemas/order/OrderListViewSchemas";
import { useOrders } from "@contexts/sales/infrastructure/hooks/orders/userOrders";
import { useShipmentActions } from "@contexts/shipping/infrastructure/hooks/shipments/useShipments";
import {
  printLabel,
  type LabelSource,
} from "@contexts/shipping/ui/labels/labelOptions";
import {
  printInvoice,
  type InvoiceVariant,
} from "@contexts/sales/ui/invoices/invoiceActions";
import { useSendInvoiceEmail } from "@contexts/sales/infrastructure/hooks/orders/useSendInvoiceEmail";
import { useAuth } from "@contexts/iam/infrastructure/hooks/auth/useAuth";
import { orderPolicies } from "@contexts/shared/domain/policies/order.policy";
import {
  applyClientNameSort,
  useOrderTableFilters,
} from "../hooks/orders/useOrderTableFilters";
import { useFlushPendingConsolidationLinks } from "@contexts/consolidation/ui/hooks/useFlushPendingConsolidationLinks";
import { useOrderDialog } from "../hooks/orders/useOrderDialog";
import { OrderDetailDialog } from "../components/order/detail/OrderDetailDialog";
import { SendInvoiceEmailDialog } from "../components/order/SendInvoiceEmailDialog";
import { OrderDeleteDialog } from "../components/order/OrderDeleteDialog";
import { OrderFilters } from "../components/order/OrderFilters";
import { OrderReport } from "../components/order/OrderReport";
import { OrdersTable } from "../components/order/orders-table/OrdersTable";
import { OrderColumnsMenu } from "../components/order/orders-table/OrderColumnsMenu";
import {
  ORDER_COLUMNS,
  allowedOrderColumns,
  type OrderDataAccess,
} from "../components/order/orders-table/orderTableColumns";
import { useColumnVisibility } from "@contexts/shared/infrastructure/hooks/useColumnVisibility";

const LIMIT_OPTIONS = [10, 20, 50];

export const OrdersPage = () => {
  useFlushPendingConsolidationLinks();
  const navigate = useNavigate();
  const location = useLocation();
  const highlightOrderId = (location.state as { highlightOrderId?: string } | null)
    ?.highlightOrderId;
  const [isPending, startTransition] = useTransition();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);

  const { state: filters, setFilter, reset: resetFilters, criteria } = useOrderTableFilters();

  // El estado de columnas vive acá, junto al resto del estado de la vista: lo
  // lee la tabla y lo cambia el menú, que está en la barra de herramientas.
  const columns = useColumnVisibility("orders");

  useEffect(() => {
    setPage(1);
  }, [criteria]);

  const {
    orders,
    pagination,
    totalPages,
    isLoading,
    refetch,
    deleteOrder,
    isDeleting,
  } = useOrders({ page, limit, ...criteria });

  const [orderToEmail, setOrderToEmail] = useState<OrderListView | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<OrderListView | null>(null);
  const { cancelShipment, isCancelling } = useShipmentActions();
  const { sendInvoiceEmail, sendingInvoiceOrderId } = useSendInvoiceEmail();
  const { user } = useAuth();

  const visibleOrders = useMemo(
    () => applyClientNameSort(orders, filters.nameSort),
    [orders, filters.nameSort],
  );

  const {
    selectedOrderId,
    selectedOrder,
    handleOpenDialog,
    handleCloseDialog,
  } = useOrderDialog(visibleOrders);

  const [showNewOrderDialog, setShowNewOrderDialog] = useState(false);
  const [downloadingLabel, setDownloadingLabel] = useState<string | null>(null);
  const [downloadingInvoice, setDownloadingInvoice] = useState<string | null>(null);

  const handlePrintLabel = async (
    order: OrderListView,
    source: LabelSource,
  ) => {
    const shipment = order.shipment;
    if (!shipment) return;
    setDownloadingLabel(order.id);
    try {
      await printLabel(shipment, source);
    } finally {
      setDownloadingLabel(null);
    }
  };

  const handlePrintInvoice = async (
    order: OrderListView,
    variant: InvoiceVariant = "jbg",
  ) => {
    setDownloadingInvoice(order.id);
    try {
      await printInvoice(order, variant);
    } finally {
      setDownloadingInvoice(null);
    }
  };

  const handleSendInvoiceEmail = (order: OrderListView) => {
    setOrderToEmail(order);
  };

  const handleConfirmInvoiceEmail = () => {
    if (!orderToEmail) return;
    sendInvoiceEmail(orderToEmail.id, {
      onSuccess: () => setOrderToEmail(null),
    });
  };

  const canCreatePartner = user ? orderPolicies.createPartner(user) : false;
  const canCreateHQ = user ? orderPolicies.createHQ(user) : false;
  const canEditPartner = user ? orderPolicies.editPartner(user) : false;
  const canEditHQ = user ? orderPolicies.editHQ(user) : false;
  const canViewReports = user ? orderPolicies.viewReports(user) : false;
  // Memoizado: la tabla recalcula sus columnas cuando cambia.
  const access = useMemo<OrderDataAccess>(
    () => ({
      financials: user ? orderPolicies.viewFinancials(user) : false,
      customerData: user ? orderPolicies.viewCustomerData(user) : false,
      shippingData: user ? orderPolicies.viewShippingData(user) : false,
      creator: user ? orderPolicies.viewCreator(user) : false,
      references: user ? orderPolicies.viewReferences(user) : false,
      collection: user ? orderPolicies.editHQ(user) : false,
    }),
    [user],
  );
  const canListAllOrders = user ? orderPolicies.listAll(user) : false;

  const canEdit = (order: OrderListView) =>
    order.type === "PARTNER" ? canEditPartner : canEditHQ;

  const canDeletePartner = user ? orderPolicies.deletePartner(user) : false;
  const canDeleteHQ = user ? orderPolicies.deleteHQ(user) : false;
  // Solo se ofrece en una orden cancelada: primero se cancela, después se
  // borra. Es una regla de la pantalla; el back no la exige.
  const canDelete = (order: OrderListView) =>
    order.status === "CANCELLED" &&
    (order.type === "PARTNER" ? canDeletePartner : canDeleteHQ);

  // El back puede rechazarla —la orden está en un consolidado, o su guía se
  // está creando—: se muestra el motivo y la confirmación queda abierta.
  const handleDelete = async () => {
    if (!orderToDelete) return;
    try {
      await deleteOrder(orderToDelete.id);
    } catch (error) {
      toast.error(parseApiError(error));
      return;
    }
    setOrderToDelete(null);
    handleCloseDialog();
  };

  const handleCreateOrder = () => {
    if (canCreatePartner && canCreateHQ) {
      setShowNewOrderDialog(true);
      return;
    }
    if (canCreateHQ) {
      startTransition(() => navigate("/orders/new/hq"));
      return;
    }
    startTransition(() => navigate("/orders/new/partner"));
  };

  // El back puede rechazarla, por ejemplo con la guía en creación y la tabla
  // todavía sin enterarse: se avisa en vez de cerrar como si nada.
  const handleCancelShipment = async (shipmentId: string) => {
    try {
      await cancelShipment(shipmentId);
      handleCloseDialog();
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  const from = pagination ? pagination.offset + 1 : 0;
  const to = pagination ? pagination.offset + orders.length : 0;
  const total = pagination?.total ?? 0;

  if (isLoading || isPending) {
    return <PageLoader text={isPending ? "Cargando nueva orden..." : "Cargando órdenes..."} />;
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl sm:text-2xl font-bold">Órdenes</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" onClick={() => { resetFilters(); refetch(); }}>
            <RefreshCw className="size-4" />
          </Button>
          {(canCreatePartner || canCreateHQ) && (
            <Button onClick={handleCreateOrder}>
              <Plus className="size-4" />
              Crear Orden
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="orders" className="flex-1 min-h-0">
        <TabsList>
          <TabsTrigger value="orders">Ordenes</TabsTrigger>
          {canViewReports && (
            <TabsTrigger value="reports">Reportes</TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="orders" className="flex-1 min-h-0 flex flex-col gap-4">
      <OrderFilters
        filters={filters}
        limit={limit}
        limitOptions={LIMIT_OPTIONS}
        showStoreFilter={canListAllOrders}
        showCollectionFilter={access.collection}
        columnsMenu={
          <OrderColumnsMenu
            columns={allowedOrderColumns(ORDER_COLUMNS, access)}
            isHidden={columns.isHidden}
            hiddenCount={columns.hiddenCount}
            onToggle={columns.toggle}
            onShowAll={columns.showAll}
          />
        }
        setFilter={setFilter}
        onLimitChange={(v) => {
          setLimit(v);
          setPage(1);
        }}
        onResetAndRefetch={() => { resetFilters(); refetch(); }}
      />

      <OrdersTable
        orders={visibleOrders}
        highlightOrderId={highlightOrderId}
        canEdit={canEdit}
        canEditHQ={canEditHQ}
        canDelete={canDelete}
        access={access}
        isHidden={columns.isHidden}
        downloadingLabel={downloadingLabel}
        downloadingInvoice={downloadingInvoice}
        sendingInvoiceOrderId={sendingInvoiceOrderId}
        onOpenDetail={handleOpenDialog}
        onPrintLabel={handlePrintLabel}
        onPrintInvoice={handlePrintInvoice}
        onSendInvoiceEmail={handleSendInvoiceEmail}
        onEdit={(order) => navigate(`/orders/${order.id}/edit`)}
        onCompleteSale={(order) => navigate(`/orders/${order.id}/edit?mode=complete`)}
        onDelete={setOrderToDelete}
      />

      {pagination && total > 0 && (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            Mostrando {from}-{to} de {total}
          </p>
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p - 1)}
              disabled={page <= 1}
            >
              <ChevronLeft className="size-4" />
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={!pagination.hasMore}
            >
              Siguiente
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}

        </TabsContent>

        {canViewReports && (
          <TabsContent value="reports" className="flex-1 min-h-0 space-y-4 overflow-auto">
            <OrderReport />
          </TabsContent>
        )}
      </Tabs>

      <OrderDetailDialog
        order={selectedOrder}
        open={!!selectedOrderId}
        onClose={handleCloseDialog}
        onCancelShipment={handleCancelShipment}
        isCancelling={isCancelling}
        sendingInvoiceOrderId={sendingInvoiceOrderId}
        onSendInvoiceEmail={handleSendInvoiceEmail}
        onDelete={setOrderToDelete}
        isDeleting={isDeleting}
      />

      <OrderDeleteDialog
        order={orderToDelete}
        open={!!orderToDelete}
        onClose={() => setOrderToDelete(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
      />

      <SendInvoiceEmailDialog
        order={orderToEmail}
        open={!!orderToEmail}
        isSending={sendingInvoiceOrderId === orderToEmail?.id}
        onClose={() => setOrderToEmail(null)}
        onConfirm={handleConfirmInvoiceEmail}
      />

      <Dialog open={showNewOrderDialog} onOpenChange={setShowNewOrderDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nueva Orden</DialogTitle>
            <DialogDescription>
              Selecciona el tipo de orden que deseas crear
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              className="cursor-pointer rounded-lg border p-4 text-left transition-all hover:shadow-md hover:border-primary/50"
              onClick={() => {
                setShowNewOrderDialog(false);
                startTransition(() => navigate("/orders/new/hq"));
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="rounded-lg bg-primary/10 p-2">
                  <Building2 className="size-5 text-primary" />
                </div>
                <span className="font-semibold">Orden oficina JBG</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Orden completa con cotización de envío, peso, producto y guía.
              </p>
            </button>
            <button
              type="button"
              className="cursor-pointer rounded-lg border p-4 text-left transition-all hover:shadow-md hover:border-primary/50"
              onClick={() => {
                setShowNewOrderDialog(false);
                startTransition(() => navigate("/orders/new/partner"));
              }}
            >
              <div className="flex items-center gap-3 mb-2">
                <div className="rounded-lg bg-primary/10 p-2">
                  {/* El mismo apretón de manos que encabeza la página que abre
                      y que marca el precio de socio en las tarifas. */}
                  <Handshake className="size-5 text-primary" />
                </div>
                <span className="font-semibold">Orden agente</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Orden simplificada: contactos, dimensiones y creación directa.
              </p>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
