import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
} from "@contexts/shared/shadcn";
import { parseApiError } from "@contexts/shared/infrastructure/http/errors";
import {
  departureFromInput,
  departureToInput,
} from "@contexts/consolidation/domain/departureDate";
import type {
  ConsolidationLocationPrimitives,
  UpdateConsolidationDetailsRequest,
} from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";
import { DepartureDatePicker } from "@contexts/consolidation/ui/components/DepartureDatePicker";
import { CountrySelect } from "@contexts/shared/ui/components/CountrySelect";

const departureFormSchema = z.object({
  // Día de salida (`YYYY-MM-DD`); vacío = sin fecha.
  plannedDepartureAt: z.string(),
  originCountry: z.string().min(1, "Selecciona un país"),
  destinationCountry: z.string().min(1, "Selecciona un país"),
});

type DepartureFormValues = z.infer<typeof departureFormSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  folio: string;
  plannedDepartureAt: string | null;
  origin: ConsolidationLocationPrimitives;
  destination: ConsolidationLocationPrimitives;
  onSave: (request: UpdateConsolidationDetailsRequest) => Promise<unknown>;
  isSaving: boolean;
}

/**
 * Cambia la salida planeada y los países de origen y destino. Sólo se abre
 * en PREPARACION (el back no acepta cambios después). Se monta al abrir, así
 * que cada apertura arranca de lo guardado. Manda sólo lo que cambió: si
 * mandara la fecha sin tocarla, la conversión a medianoche local podría
 * moverla y el historial diría que cambió.
 */
export const ConsolidationDepartureDialog = ({
  open,
  onOpenChange,
  folio,
  plannedDepartureAt,
  origin,
  destination,
  onSave,
  isSaving,
}: Props) => {
  const {
    control,
    handleSubmit,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<DepartureFormValues>({
    resolver: zodResolver(departureFormSchema),
    defaultValues: {
      plannedDepartureAt: departureToInput(plannedDepartureAt),
      originCountry: origin.country,
      destinationCountry: destination.country,
    },
  });

  const onSubmit = async (values: DepartureFormValues) => {
    const request: UpdateConsolidationDetailsRequest = {};
    if (dirtyFields.plannedDepartureAt) {
      request.plannedDepartureAt = departureFromInput(values.plannedDepartureAt);
    }
    if (dirtyFields.originCountry) {
      request.origin = { ...origin, country: values.originCountry };
    }
    if (dirtyFields.destinationCountry) {
      request.destination = { ...destination, country: values.destinationCountry };
    }
    try {
      await onSave(request);
      toast.success("Datos de salida actualizados");
      onOpenChange(false);
    } catch (error) {
      toast.error(parseApiError(error));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Salida y países</DialogTitle>
          <DialogDescription>
            Consolidado <span className="font-mono font-medium text-foreground">{folio}</span>
          </DialogDescription>
        </DialogHeader>

        <form id="consolidation-departure-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="departure-date">Fecha de salida</Label>
            <Controller
              control={control}
              name="plannedDepartureAt"
              render={({ field }) => (
                <DepartureDatePicker
                  id="departure-date"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="departure-origin-country">País de origen</Label>
            <Controller
              control={control}
              name="originCountry"
              render={({ field }) => (
                <CountrySelect
                  id="departure-origin-country"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.originCountry && (
              <p className="text-xs text-destructive">{errors.originCountry.message}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="departure-destination-country">País de destino</Label>
            <Controller
              control={control}
              name="destinationCountry"
              render={({ field }) => (
                <CountrySelect
                  id="departure-destination-country"
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
            {errors.destinationCountry && (
              <p className="text-xs text-destructive">{errors.destinationCountry.message}</p>
            )}
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isSaving}>
            Cancelar
          </Button>
          <Button type="submit" form="consolidation-departure-form" disabled={!isDirty || isSaving}>
            {isSaving ? "Guardando..." : "Guardar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
