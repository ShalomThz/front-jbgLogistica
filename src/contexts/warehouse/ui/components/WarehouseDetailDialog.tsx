import { STATUS_CONFIG } from "@/contexts/customer-warehouse/ui/components/PackageCard";
import { formatCustomerNumber } from "@contexts/shared/domain/formatCustomerNumber";
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Separator,
} from "@contexts/shared/shadcn";
import { Boxes, ChevronLeft, ChevronRight, Download, Images, Package, Pencil, Printer, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { PackageListViewPrimitives } from "../../domain/WarehousePackageSchema";

function DetailRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="col-span-2 text-sm">{value || "—"}</span>
    </div>
  );
}

interface Props {
  pkg: PackageListViewPrimitives | null;
  open: boolean;
  onClose: () => void;
  onEdit?: (pkg: PackageListViewPrimitives) => void;
  onEditGroup?: (pkg: PackageListViewPrimitives) => void;
  onDelete?: (pkg: PackageListViewPrimitives) => void;
  onDownloadReceipt?: (id: string) => void;
  isDownloadingReceipt?: boolean;
  onPrintReceipt?: (id: string) => void;
  isPrintingReceipt?: boolean;
}

export const WarehouseDetailDialog = ({
  pkg,
  open,
  onClose,
  onEdit,
  onEditGroup,
  onDelete,
  onDownloadReceipt,
  isDownloadingReceipt,
  onPrintReceipt,
  isPrintingReceipt,
}: Props) => {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const photos = pkg?.photos ?? [];

  // Keyboard navigation for lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight")
        setLightboxIndex((i) => (i !== null ? (i + 1) % photos.length : null));
      if (e.key === "ArrowLeft")
        setLightboxIndex((i) =>
          i !== null ? (i - 1 + photos.length) % photos.length : null,
        );
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxIndex, photos.length]);

  if (!pkg) return null;

  const createdDate = new Date(pkg.createdAt).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const boxSummaries = pkg.boxes.map((b) =>
    `${b.dimensions.length}×${b.dimensions.width}×${b.dimensions.height} ${b.dimensions.unit} · ${b.weight.value} ${b.weight.unit}`
  );

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v && lightboxIndex !== null) return; // lightbox is open — keep dialog alive
          if (!v) onClose();
        }}
      >
        <DialogContent className="flex flex-col w-[95vw] sm:max-w-2xl md:max-w-3xl max-h-[90vh] pt-8">
          <DialogHeader className="shrink-0">
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Package className="size-5" />
                Paquete {pkg.id.slice(0, 8)}
              </span>
              <Badge variant="outline" className={STATUS_CONFIG[pkg.status].badgeClass}>
                {STATUS_CONFIG[pkg.status].label}
              </Badge>
            </DialogTitle>
            <DialogDescription>Ingresado el {createdDate}</DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto min-h-0 space-y-4 pr-1">
            {photos.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <Images className="size-4" />
                  Fotos ({photos.length})
                </h4>
                <div className="grid grid-cols-4 gap-2">
                  {photos.map((src, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setLightboxIndex(i)}
                      className="aspect-square w-full rounded-md overflow-hidden border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <img
                        src={src}
                        alt={`Foto ${i + 1}`}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                      />
                    </button>
                  ))}
                </div>
                <Separator />
              </div>
            )}

            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Información del paquete</h4>
              <div className="rounded-md border p-3 space-y-1">
                <DetailRow label="Factura oficial" value={pkg.officialInvoice} />
                <DetailRow label="Folio grupo" value={pkg.groupId ? pkg.groupInvoiceNumber || pkg.groupId.slice(0, 8) : "Sin grupo"} />
                {boxSummaries.map((summary, i) => (
                  <DetailRow key={i} label={`Caja ${i + 1}`} value={summary} />
                ))}
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Referencias</h4>
              <div className="rounded-md border p-3 space-y-1">
                <DetailRow label="Proveedor" value={pkg.provider.name} />
                <DetailRow label="Repartidor proveedor" value={pkg.providerDetails.deliveryPerson} />
                <DetailRow label="Factura proveedor" value={pkg.providerDetails.supplierInvoice ?? undefined} />
                <DetailRow label="Cliente" value={pkg.customer.name} />
                {pkg.customer.customerNumber != null && (
                  <DetailRow label="No. Cliente" value={formatCustomerNumber(pkg.customer.customerNumber)} />
                )}
                <DetailRow label="Tienda" value={pkg.store.name} />
                <DetailRow label="Registrado por" value={pkg.user.name} />
              </div>
            </div>
            <Separator />
            <div className="space-y-2">
              <h4 className="text-sm font-semibold">Auditoría</h4>
              <div className="rounded-md border p-3 space-y-1">
                <DetailRow label="Creado" value={createdDate} />
                <DetailRow
                  label="Actualizado"
                  value={new Date(pkg.updatedAt).toLocaleDateString("es-MX", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="shrink-0 sm:flex-wrap">
            {onDelete && (
              <Button
                variant="outline"
                size="sm"
                className="text-destructive hover:text-destructive sm:mr-auto"
                onClick={() => onDelete(pkg)}
              >
                <Trash2 className="size-4" />
                Eliminar
              </Button>
            )}
            {onDownloadReceipt && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onDownloadReceipt(pkg.id)}
                disabled={isDownloadingReceipt}
              >
                <Download className="size-4" />
                {isDownloadingReceipt ? "Generando..." : "Descargar recibo"}
              </Button>
            )}
            {onPrintReceipt && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPrintReceipt(pkg.id)}
                disabled={isPrintingReceipt}
              >
                <Printer className="size-4" />
                {isPrintingReceipt ? "Preparando..." : "Imprimir recibo"}
              </Button>
            )}
            {onEditGroup && pkg.groupId && (
              <Button variant="outline" size="sm" onClick={() => onEditGroup(pkg)}>
                <Boxes className="size-4" />
                Editar grupo
              </Button>
            )}
            {onEdit && (
              <Button size="sm" onClick={() => onEdit(pkg)}>
                <Pencil className="size-4" />
                Editar
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Lightbox — rendered in a portal so it sits above the Dialog overlay */}
      {lightboxIndex !== null && createPortal(
        <div
          className="fixed inset-0 z-9999 flex items-center justify-center bg-black/95 pointer-events-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIndex(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute top-4 right-4 text-white/80 hover:text-white"
          >
            <X className="size-7" />
          </button>

          <span className="absolute top-4 left-1/2 -translate-x-1/2 text-sm text-white/70">
            {lightboxIndex + 1} / {photos.length}
          </span>

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setLightboxIndex((i) => i !== null ? (i - 1 + photos.length) % photos.length : null)}
              className="absolute left-4 text-white/80 hover:text-white"
            >
              <ChevronLeft className="size-10" />
            </button>
          )}

          <img
            src={photos[lightboxIndex]}
            alt={`Foto ${lightboxIndex + 1}`}
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
          />

          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setLightboxIndex((i) => i !== null ? (i + 1) % photos.length : null)}
              className="absolute right-4 text-white/80 hover:text-white"
            >
              <ChevronRight className="size-10" />
            </button>
          )}
        </div>,
        document.body,
      )}
    </>
  );
};
