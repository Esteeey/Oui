import type { SyncKind } from './store';

/** Logique pure de synchronisation (testée sans réseau). */
export const DOC_ID = '_';

export interface RemoteRow {
  store: string;
  id: string;
  data: unknown;
  deleted: boolean;
  updated_at: number; // horodatage de la modification (ms, côté appareil)
  server_seq?: number;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Ids d'éléments modifiés entre deux valeurs d'un store. */
export function changedIds(kind: SyncKind, prev: unknown, next: unknown): string[] {
  if (!kind) return [];
  if (kind === 'doc') return same(prev, next) ? [] : [DOC_ID];
  const a = (prev ?? {}) as Record<string, unknown>, b = (next ?? {}) as Record<string, unknown>;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((id) => !same(a[id], b[id]));
}

/** Élément courant (undefined = supprimé). */
export function itemOf(kind: SyncKind, value: unknown, id: string): unknown {
  if (kind === 'doc') return value;
  return ((value ?? {}) as Record<string, unknown>)[id];
}
export function itemIds(kind: SyncKind, value: unknown): string[] {
  if (!kind) return [];
  return kind === 'doc' ? [DOC_ID] : Object.keys((value ?? {}) as object);
}

/** Applique un enregistrement distant à la valeur locale. */
export function applyRow(kind: SyncKind, value: unknown, row: RemoteRow): unknown {
  if (kind === 'doc') return row.deleted ? value : row.data;
  const map = { ...((value ?? {}) as Record<string, unknown>) };
  if (row.deleted) delete map[row.id];
  else map[row.id] = row.data;
  return map;
}

/** Le distant doit-il écraser le local ? La modification la plus récente gagne. */
export const remoteWins = (row: RemoteRow, localT: number | undefined) => row.updated_at > (localT ?? 0);
