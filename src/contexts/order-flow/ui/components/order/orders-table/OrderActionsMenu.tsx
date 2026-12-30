import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@contexts/shared/shadcn";
import { Loader2, MoreHorizontal } from "lucide-react";
import { Fragment } from "react";
import {
  useOrderActions,
  type UseOrderActionsInput,
} from "../../../hooks/orders/useOrderActions";
import { DisabledReason } from "../DisabledReason";
import { groupOrderActions } from "../orderActions";

/** El menú `⋯` de la tabla. Qué ofrece lo decide `buildOrderActions`, igual
 * que en la hoja del celular; aquí solo se dibuja como menú. */
export const OrderActionsMenu = (props: UseOrderActionsInput) => {
  const groups = groupOrderActions(useOrderActions(props));
  // Un menú que se abre vacío no sirve: sin acciones no hay botón.
  if (groups.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Acciones">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {groups.map((group, index) => (
          <Fragment key={group[0].group}>
            {index > 0 && <DropdownMenuSeparator />}
            {group.map((action) => {
              const Icon = action.loading ? Loader2 : action.icon;
              return (
                <DisabledReason
                  key={action.id}
                  reason={action.disabledReason}
                  className="block"
                >
                  <DropdownMenuItem
                    className={action.menuClassName}
                    disabled={action.disabled}
                    onClick={action.onSelect}
                  >
                    <Icon
                      className={action.loading ? "size-4 animate-spin" : "size-4"}
                    />
                    {action.label}
                  </DropdownMenuItem>
                </DisabledReason>
              );
            })}
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
