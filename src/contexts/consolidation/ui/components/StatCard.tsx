import type { ElementType } from "react";
import { Card, CardContent } from "@contexts/shared/shadcn";

interface Props {
  label: string;
  value: string | number;
  icon: ElementType;
  colorClass?: string;
  /** Detalle completo para el tooltip nativo cuando el valor se trunca (p. ej. placas/licencia). */
  title?: string;
}

/** Tarjeta compacta de una métrica: etiqueta, valor y un ícono. */
export function StatCard({
  label,
  value,
  icon: Icon,
  colorClass = "text-primary",
  title,
}: Props) {
  return (
    <Card className="py-0">
      <CardContent className="flex items-center justify-between gap-2 p-3">
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          <p className="truncate text-xl font-bold" title={title}>
            {value}
          </p>
        </div>
        <div className={`shrink-0 rounded-full bg-muted p-2 ${colorClass}`}>
          <Icon className="size-4" />
        </div>
      </CardContent>
    </Card>
  );
}
