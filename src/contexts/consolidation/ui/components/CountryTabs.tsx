import { useNavigate } from "react-router-dom";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { CountrySelect } from "@contexts/shared/ui/components/CountrySelect";
import { countryFlag } from "@contexts/shared/domain/countryFlag";
import type { ConsolidationCountryMetrics } from "@contexts/consolidation/domain/schemas/consolidation/Consolidation";

interface Props {
  countries: ConsolidationCountryMetrics[];
  names: Record<string, string>;
  /** Código ISO elegido, o "all". */
  selected: string;
  onSelect: (country: string) => void;
  canCreate: boolean;
}

/** Una pastilla por país de destino con su conteo de consolidados activos
 * (sin conciliados), más "Todos". Un país sólo con conciliados sale con 0:
 * su pestaña sigue filtrando el listado. "Agregar país" no guarda nada: lleva
 * a crear el primer consolidado de ese país. */
export const CountryTabs = ({ countries, names, selected, onSelect, canCreate }: Props) => {
  const navigate = useNavigate();
  const total = countries.reduce((sum, c) => sum + c.consolidations, 0);

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
      <Pill active={selected === "all"} count={total} onClick={() => onSelect("all")}>
        Todos
      </Pill>
      {countries.map((c) => (
        <Pill
          key={c.country}
          active={selected === c.country}
          count={c.consolidations}
          onClick={() => onSelect(selected === c.country ? "all" : c.country)}
        >
          <span aria-hidden>{countryFlag(c.country)}</span>
          {names[c.country] ?? c.country}
        </Pill>
      ))}
      {canCreate && (
        <CountrySelect
          value=""
          onChange={(code) => navigate(`/consolidations/new?country=${code}`)}
          placeholder="+ Agregar país"
          className="h-7 w-40 shrink-0 rounded-full border-dashed text-xs"
        />
      )}
    </div>
  );
};

const Pill = ({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count: number;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    title={`${count} ${count === 1 ? "consolidado activo" : "consolidados activos"} (sin conciliados)`}
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
      active
        ? "border-transparent bg-primary text-primary-foreground"
        : "bg-muted text-muted-foreground hover:border-primary/40 hover:text-foreground",
    )}
  >
    {children}
    <span
      className={cn(
        "rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold tabular-nums",
        active ? "bg-primary-foreground/20" : "bg-background text-foreground",
      )}
    >
      {count}
    </span>
  </button>
);
