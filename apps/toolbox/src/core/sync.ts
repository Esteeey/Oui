import { AppState } from 'react-native';
import { getStore, onLocalChange, PersistedStore, syncedStores } from './store';
import { supabase, TABLE } from './supabase';
import { applyRow, changedIds, itemIds, itemOf, remoteWins, type RemoteRow } from './syncLogic';

/**
 * Synchronisation avec la base en ligne.
 * - Chaque modification locale est notée (« à envoyer ») puis envoyée quelques secondes après.
 * - Les modifications faites sur un autre appareil sont récupérées au démarrage, au retour dans l'app et chaque minute.
 * - Hors ligne, tout continue en local ; l'envoi reprend dès que le réseau revient.
 */
interface SyncMeta {
  userId: string | null;
  cursor: number | null; // dernier server_seq reçu (ordre des écritures côté serveur)
  versions: Record<string, Record<string, number>>; // store → id → updated_at connu
  dirty: Record<string, Record<string, number>>; // store → id → updated_at à envoyer
  lastSync: number | null;
}
const emptyMeta: SyncMeta = { userId: null, cursor: null, versions: {}, dirty: {}, lastSync: null };
export const syncMeta = new PersistedStore<SyncMeta>('core:sync', emptyMeta, (r) => ({ ...emptyMeta, ...r }), false);

export type SyncStatus = { state: 'off' | 'idle' | 'syncing' | 'error'; message?: string };
export const syncStatus = new PersistedStore<SyncStatus>('core:sync-status', { state: 'off' }, undefined, false);

let pushTimer: ReturnType<typeof setTimeout> | undefined;
let running: Promise<void> | null = null;
let started = false;

function markDirty(storeKey: string, ids: string[], t: number) {
  if (!ids.length) return;
  syncMeta.set((m) => {
    const dirty = { ...m.dirty, [storeKey]: { ...m.dirty[storeKey] } };
    const versions = { ...m.versions, [storeKey]: { ...m.versions[storeKey] } };
    for (const id of ids) {
      dirty[storeKey][id] = t;
      versions[storeKey][id] = t;
    }
    return { ...m, dirty, versions };
  });
}

const pendingCount = () => Object.values(syncMeta.get().dirty).reduce((n, d) => n + Object.keys(d).length, 0);
export { pendingCount };

async function pull(userId: string) {
  let cursor = syncMeta.get().cursor;
  for (;;) {
    let q = supabase!.from(TABLE).select('store,id,data,deleted,updated_at,server_seq').eq('user_id', userId).order('server_seq').limit(500);
    if (cursor) q = q.gt('server_seq', cursor);
    const { data, error } = await q;
    if (error) throw error;
    const rows = (data ?? []) as RemoteRow[];
    for (const row of rows) {
      const store = getStore(row.store);
      const m = syncMeta.get();
      if (store?.sync && remoteWins(row, m.versions[row.store]?.[row.id])) {
        store.set((v: unknown) => applyRow(store.sync, v, row), true);
        syncMeta.set((mm) => {
          const dirty = { ...mm.dirty, [row.store]: { ...mm.dirty[row.store] } };
          delete dirty[row.store][row.id];
          return { ...mm, dirty, versions: { ...mm.versions, [row.store]: { ...mm.versions[row.store], [row.id]: row.updated_at } } };
        });
      }
      cursor = row.server_seq ?? cursor;
    }
    syncMeta.set((mm) => ({ ...mm, cursor }));
    if (rows.length < 500) break;
  }
}

async function push(userId: string) {
  const dirty = syncMeta.get().dirty;
  const rows: (RemoteRow & { user_id: string })[] = [];
  for (const [storeKey, ids] of Object.entries(dirty)) {
    const store = getStore(storeKey);
    if (!store?.sync) continue;
    for (const [id, t] of Object.entries(ids)) {
      const item = itemOf(store.sync, store.get(), id);
      rows.push({ user_id: userId, store: storeKey, id, data: item ?? null, deleted: item === undefined, updated_at: t });
    }
  }
  for (let i = 0; i < rows.length; i += 200) {
    const batch = rows.slice(i, i + 200);
    const { error } = await supabase!.from(TABLE).upsert(batch, { onConflict: 'user_id,store,id' });
    if (error) throw error;
    // on retire de la file ce qui n'a pas été remodifié pendant l'envoi
    syncMeta.set((m) => {
      const d = { ...m.dirty };
      for (const r of batch) {
        if (d[r.store]?.[r.id] === r.updated_at) {
          d[r.store] = { ...d[r.store] };
          delete d[r.store][r.id];
        }
      }
      return { ...m, dirty: d };
    });
  }
}

/** Synchronise maintenant (récupère puis envoie). Sans effet si non connecté. */
export function syncNow(): Promise<void> {
  if (running) return running;
  running = (async () => {
    if (!supabase) return syncStatus.set({ state: 'off' }, true);
    const { data } = await supabase.auth.getSession();
    const user = data.session?.user;
    if (!user) return syncStatus.set({ state: 'off' }, true);
    adoptLocalData(user.id);
    syncStatus.set({ state: 'syncing' }, true);
    try {
      await pull(user.id);
      await push(user.id);
      syncMeta.set((m) => ({ ...m, lastSync: Date.now() }));
      syncStatus.set({ state: 'idle' }, true);
    } catch (e: any) {
      syncStatus.set({ state: 'error', message: e?.message ?? String(e) }, true);
    }
  })().finally(() => (running = null));
  return running;
}

/**
 * Premier passage d'un compte sur cet appareil : toutes les données locales sont proposées à l'envoi,
 * avec leur vraie date de modification si on la connaît (sinon une date très ancienne) :
 * pour chaque élément, la version la plus récente entre l'appareil et la base est gardée.
 */
function adoptLocalData(userId: string) {
  const m = syncMeta.get();
  if (m.userId === userId) return;
  const dirty: SyncMeta['dirty'] = {};
  for (const s of syncedStores()) {
    dirty[s.key] = Object.fromEntries(itemIds(s.sync, s.get()).map((id) => [id, m.versions[s.key]?.[id] ?? 1]));
  }
  syncMeta.set({ ...emptyMeta, userId, dirty, versions: structuredClone(dirty) });
}

const schedulePush = () => {
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncNow, 2000);
};

/** À appeler une fois au démarrage, après le chargement des données. */
export function startSync() {
  if (started) return;
  started = true;
  onLocalChange((store, prev, next) => {
    if (!store.sync) return;
    markDirty(store.key, changedIds(store.sync, prev, next), Date.now());
    schedulePush();
  });
  if (!supabase) return;
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') syncNow();
    if (event === 'SIGNED_OUT') syncStatus.set({ state: 'off' }, true);
  });
  AppState.addEventListener('change', (s) => s === 'active' && syncNow());
  setInterval(syncNow, 60_000);
}

export async function signOut() {
  await syncNow();
  await supabase?.auth.signOut();
  // on garde les dates de modification connues pour une prochaine connexion
  syncMeta.set((m) => ({ ...emptyMeta, versions: m.versions }));
}
