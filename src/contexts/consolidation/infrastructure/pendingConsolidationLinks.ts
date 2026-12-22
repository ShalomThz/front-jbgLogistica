import type { PendingConsolidationLink } from "@contexts/consolidation/application/linkOrderToConsolidation";

/**
 * Respaldo en localStorage de los links orden→consolidado en curso: si se
 * pierde la conexión o se recarga la página a medio intento, el link no
 * queda huérfano — sigue aquí para que `useFlushPendingConsolidationLinks`
 * (montado en /orders) lo reintente solo al volver.
 */
const STORAGE_KEY = "jbg:pending-consolidation-links";

type StoredLink = PendingConsolidationLink & { createdAt: string };

function readAll(): StoredLink[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredLink[]) : [];
  } catch {
    return [];
  }
}

function writeAll(links: StoredLink[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links));
  } catch {
    // Almacenamiento lleno o bloqueado: el reintento en la pantalla de éxito
    // sigue funcionando dentro de esta sesión, solo no sobrevive un reload.
  }
}

export function savePendingConsolidationLink(
  link: PendingConsolidationLink,
): void {
  const links = readAll().filter((l) => l.orderId !== link.orderId);
  links.push({ ...link, createdAt: new Date().toISOString() });
  writeAll(links);
}

export function clearPendingConsolidationLink(orderId: string): void {
  writeAll(readAll().filter((l) => l.orderId !== orderId));
}

export function listPendingConsolidationLinks(): StoredLink[] {
  return readAll();
}
