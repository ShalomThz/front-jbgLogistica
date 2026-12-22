import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@contexts/shared/shadcn";
import { cn } from "@contexts/shared/shadcn/lib/utils";
import { useCountries } from "@contexts/shared/infrastructure/hooks/useCountries";
import { Check, ChevronsUpDown } from "lucide-react";
import { useState } from "react";

interface CountrySelectProps {
  value?: string;
  onChange: (code: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Para ligarlo con su `<Label htmlFor>`: va en el botón que lo abre. */
  id?: string;
}

export function CountrySelect({
  value,
  onChange,
  placeholder = "Seleccionar país",
  disabled = false,
  className,
  id,
}: CountrySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const { countries } = useCountries({ search });

  const selected = countries.find((c) => c.code === value);

  return (
    // `modal`: dentro de un Dialog, el bloqueo de scroll de éste cancela la
    // rueda del mouse sobre el popover, que vive en otro portal — la lista de
    // ~200 países quedaba sin poder scrollearse. Con el popover en modo modal,
    // Radix lo registra como área con scroll permitido.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between font-normal", className)}
        >
          {selected ? (
            <span className="truncate">{selected.name}</span>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Buscar país..."
            onValueChange={(val) => {
              setSearch(val);
            }}
          />
          <CommandList>
            <CommandEmpty>Sin resultados</CommandEmpty>
            <CommandGroup>
              {countries.map((c) => (
                <CommandItem
                  key={c.code}
                  value={c.code}
                  onSelect={() => {
                    onChange(c.code);
                    setOpen(false);
                    setSearch("");
                  }}
                >
                  <Check
                    className={cn(
                      "mr-2 size-4",
                      value === c.code ? "opacity-100" : "opacity-0",
                    )}
                  />
                  {c.name}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
