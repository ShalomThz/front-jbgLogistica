import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@contexts/shared/shadcn";
import { Boxes, Check, ChevronsUpDown, Store, X } from "lucide-react";
import { useMemo, useState, type UIEvent } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { useInfiniteStores } from "@contexts/iam/infrastructure/hooks/stores/useInfiniteStores";
import { useStores } from "@contexts/iam/infrastructure/hooks/stores/useStores";
import { useAuth } from "@contexts/iam/infrastructure/hooks/auth/useAuth";
import { iamPolicies } from "@contexts/shared/domain/policies/iam.policy";
import { useDebouncedValue } from "@contexts/shared/infrastructure/hooks/useDebouncedValue";
import { useConsolidations } from "@contexts/consolidation/infrastructure/hooks/useConsolidations";
import type { BaseOrderFormValues } from "@contexts/order-flow/domain/schemas/NewOrderForm";

// Solo se puede elegir un consolidado que todavía admite órdenes: ver
// `isLockedStage` en el back (a partir de "SELLADO" ya no se agregan).
const OPEN_FOR_ORDERS_STAGES = ["PREPARACION", "CARGANDO"] as const;

interface OrderReferencesCardProps {
  selectedStoreId?: string;
  onStoreChange?: (storeId: string) => void;
}

export function OrderReferencesCard({ selectedStoreId, onStoreChange }: OrderReferencesCardProps = {}) {
  const { register, setValue, control, clearErrors, formState: { errors } } = useFormContext<BaseOrderFormValues>();
  const { user } = useAuth();
  const canPickStore = user ? iamPolicies.listStores(user) : false;
  const [storeOpen, setStoreOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [consolidationOpen, setConsolidationOpen] = useState(false);
  const [consolidationSearch, setConsolidationSearch] = useState("");
  const debouncedConsolidationSearch = useDebouncedValue(consolidationSearch, 300);
  const selectedConsolidationId = useWatch({
    control,
    name: "orderData.consolidationId",
  });

  const { consolidations, isLoading: isLoadingConsolidations } = useConsolidations({
    limit: 20,
    search: debouncedConsolidationSearch.trim() || undefined,
    filters: [
      { field: "stage", filterOperator: "IN", value: OPEN_FOR_ORDERS_STAGES },
    ],
  });

  // Se guarda al elegir, aparte de la lista: la lista trae sólo 20 resultados
  // filtrados por lo que se esté buscando, y si se limpia el buscador o se
  // reabre el combobox el consolidado ya elegido podría no seguir ahí.
  const [selectedConsolidationLabel, setSelectedConsolidationLabel] =
    useState<string | null>(null);

  const {
    stores,
    isLoading: isLoadingStores,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfiniteStores({
    search: debouncedSearch.trim() || undefined,
    limit: 10,
    enabled: storeOpen,
  });

  const selectedFilters = useMemo(
    () =>
      selectedStoreId
        ? [{ field: "id", filterOperator: "=" as const, value: selectedStoreId }]
        : [],
    [selectedStoreId],
  );

  const { stores: selectedStoreResult } = useStores({
    filters: selectedFilters,
    enabled: !!selectedStoreId,
  });

  const selectedStoreName =
    stores.find((s) => s.id === selectedStoreId)?.name ??
    selectedStoreResult[0]?.name;

  const handleListScroll = (e: UIEvent<HTMLDivElement>) => {
    if (!hasNextPage || isFetchingNextPage) return;
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 40) {
      fetchNextPage();
    }
  };

  return (
    <Card className="mb-6 shadow-none transition-shadow focus-within:shadow-md focus-within:shadow-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Información de la Orden</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 pt-0">
        <div className="space-y-1">
          <Label htmlFor="store-select">Tienda *</Label>
          {onStoreChange && canPickStore ? (
            <Popover open={storeOpen} onOpenChange={setStoreOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="store-select"
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={storeOpen}
                  className="w-full justify-between font-normal"
                >
                  {selectedStoreName ? (
                    selectedStoreName
                  ) : (
                    <span className="text-muted-foreground">Selecciona una tienda</span>
                  )}
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Buscar tienda..."
                    value={search}
                    onValueChange={setSearch}
                  />
                  <CommandList onScroll={handleListScroll}>
                    {isLoadingStores && (
                      <div className="py-4 text-center text-sm text-muted-foreground">
                        Buscando...
                      </div>
                    )}
                    {!isLoadingStores && (
                      <CommandEmpty>No se encontraron tiendas.</CommandEmpty>
                    )}
                    <CommandGroup>
                      {stores.map((store) => (
                        <CommandItem
                          key={store.id}
                          value={store.id}
                          onSelect={() => {
                            onStoreChange(store.id);
                            setStoreOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              selectedStoreId === store.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {store.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                    {isFetchingNextPage && (
                      <div className="py-2 text-center text-xs text-muted-foreground">
                        Cargando más...
                      </div>
                    )}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          ) : (
            <div className="flex h-9 items-center gap-2 rounded-md border bg-muted px-3 text-sm text-muted-foreground">
              <Store className="size-4" />
              {selectedStoreName ?? user?.store.name ?? "—"}
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <Label htmlFor="order-number">Factura jbg*</Label>
            <Input
              id="order-number"
              aria-invalid={!!errors.orderData?.orderNumber}
              placeholder="Ej: ORD-001234"
              {...register("orderData.orderNumber", {
                onChange: () => clearErrors("orderData.orderNumber"),
              })}
            />
            {errors.orderData?.orderNumber && (
              <p className="text-sm text-destructive">{errors.orderData.orderNumber.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <Label htmlFor="partner-order-number">Orden o factura  tienda o agente</Label>
            <Input
              id="partner-order-number"
              aria-invalid={!!errors.orderData?.partnerOrderNumber}
              placeholder="Ej: PART-567890"
              {...register("orderData.partnerOrderNumber", {
                onChange: () => clearErrors("orderData.partnerOrderNumber"),
              })}
            />
            {errors.orderData?.partnerOrderNumber && (
              <p className="text-sm text-destructive">{errors.orderData.partnerOrderNumber.message}</p>
            )}
          </div>
        </div>
        <div className="space-y-1">
          <Label htmlFor="consolidation-select">Pertenece a un consolidado</Label>
          <div className="flex gap-2">
            <Popover open={consolidationOpen} onOpenChange={setConsolidationOpen}>
              <PopoverTrigger asChild>
                <Button
                  id="consolidation-select"
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={consolidationOpen}
                  className="w-full justify-between font-normal"
                >
                  {selectedConsolidationId && selectedConsolidationLabel ? (
                    <span className="flex items-center gap-2 truncate">
                      <Boxes className="size-4 shrink-0 text-muted-foreground" />
                      {selectedConsolidationLabel}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Ninguno (opcional)</span>
                  )}
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Command shouldFilter={false}>
                  <CommandInput
                    placeholder="Buscar por folio o destino..."
                    value={consolidationSearch}
                    onValueChange={setConsolidationSearch}
                  />
                  <CommandList>
                    {isLoadingConsolidations && (
                      <div className="py-4 text-center text-sm text-muted-foreground">
                        Buscando...
                      </div>
                    )}
                    {!isLoadingConsolidations && (
                      <CommandEmpty>No hay consolidados abiertos.</CommandEmpty>
                    )}
                    <CommandGroup>
                      {consolidations.map(({ consolidation }) => (
                        <CommandItem
                          key={consolidation.id}
                          value={consolidation.id}
                          onSelect={() => {
                            const label = `${consolidation.folio} — ${consolidation.destination.label}`;
                            setValue("orderData.consolidationId", consolidation.id, {
                              shouldDirty: true,
                            });
                            setSelectedConsolidationLabel(label);
                            setConsolidationOpen(false);
                          }}
                        >
                          <Check
                            className={cn(
                              "mr-2 size-4",
                              selectedConsolidationId === consolidation.id ? "opacity-100" : "opacity-0",
                            )}
                          />
                          {consolidation.folio} — {consolidation.destination.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            {selectedConsolidationId && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Quitar consolidado"
                onClick={() => {
                  setValue("orderData.consolidationId", null, { shouldDirty: true });
                  setSelectedConsolidationLabel(null);
                }}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Al terminar la venta, la orden se agrega automáticamente a este
            consolidado.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
