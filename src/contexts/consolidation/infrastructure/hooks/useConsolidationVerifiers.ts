import { useQuery } from "@tanstack/react-query";
import { consolidationRepository } from "@contexts/consolidation/infrastructure/services/consolidationRepository";
import { consolidationKeys } from "./consolidationKeys";

/** Todos los que pueden quedar como verificador de una orden del consolidado,
 * sin tope: el back los filtra por permiso. Sólo para quien puede verificar. */
export const useConsolidationVerifiers = ({ enabled }: { enabled: boolean }) => {
  const { data } = useQuery({
    queryKey: consolidationKeys.verifiers(),
    queryFn: () => consolidationRepository.verifiers(),
    enabled,
  });
  return { verifiers: data ?? [] };
};
