import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Faux serveur Supabase partagé entre deux « appareils » (instances séparées des modules). */
const server = { rows: new Map<string, any>(), seq: 0 };
function fakeClient() {
  return {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'u1' } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
    },
    from: () => {
      const f: any = { gtv: null as number | null };
      const q: any = {
        select: () => q, eq: () => q, order: () => q, limit: () => q,
        gt: (_: string, v: number) => ((f.gtv = v), q),
        then: (res: any) => {
          const data = [...server.rows.values()].filter((r) => f.gtv == null || r.server_seq > f.gtv).sort((a, b) => a.server_seq - b.server_seq);
          return Promise.resolve({ data: structuredClone(data), error: null }).then(res);
        },
        upsert: async (rows: any[]) => {
          for (const r of rows) {
            const k = `${r.store}|${r.id}`;
            const old = server.rows.get(k);
            if (old && r.updated_at < old.updated_at) continue; // comme le déclencheur SQL
            server.rows.set(k, { ...structuredClone(r), server_seq: ++server.seq });
          }
          return { error: null };
        },
      };
      return q;
    },
  };
}

async function device() {
  vi.resetModules();
  const disk = new Map<string, string>();
  vi.doMock('@react-native-async-storage/async-storage', () => ({
    default: { getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => void disk.set(k, v) },
  }));
  vi.doMock('react-native', () => ({ AppState: { addEventListener() {} }, Platform: { OS: 'android' } }));
  vi.doMock('./supabase', () => ({ supabase: fakeClient(), TABLE: 't' }));
  const store = await import('./store');
  const sync = await import('./sync');
  const days = new store.PersistedStore<Record<string, any>>('days', {}, undefined, 'map');
  const prefs = new store.PersistedStore<{ rate: number }>('prefs', { rate: 10 });
  await store.loadAllStores();
  sync.startSync();
  return { days, prefs, sync };
}

beforeEach(() => {
  server.rows.clear();
  server.seq = 0;
  vi.useFakeTimers({ toFake: ['setTimeout', 'setInterval', 'Date'] });
  vi.setSystemTime(1_000_000);
});

describe('synchronisation entre deux appareils', () => {
  it('ajout, modification, suppression et réglages circulent ; la plus récente gagne', async () => {
    const android = await device();
    android.days.set({ '2026-12-01': { h: 7 } });
    await android.sync.syncNow();
    expect(server.rows.size).toBe(2); // la journée + les réglages

    const iphone = await device();
    iphone.days.set({ '2026-11-30': { h: 8 } }); // donnée locale avant 1re connexion
    await iphone.sync.syncNow();
    expect(iphone.days.get()).toEqual({ '2026-12-01': { h: 7 }, '2026-11-30': { h: 8 } });

    vi.setSystemTime(2_000_000);
    iphone.days.set((d) => ({ ...d, '2026-12-01': { h: 9 } }));
    iphone.prefs.set({ rate: 15 });
    await iphone.sync.syncNow();

    vi.setSystemTime(3_000_000);
    android.days.set((d) => { const { ['2026-12-01']: _, ...r } = d; return r; }); // suppression plus récente
    await android.sync.syncNow();
    expect(android.days.get()).toEqual({ '2026-11-30': { h: 8 } });
    expect(android.prefs.get()).toEqual({ rate: 15 });

    await iphone.sync.syncNow();
    expect(iphone.days.get()).toEqual({ '2026-11-30': { h: 8 } });
    expect(android.sync.pendingCount()).toBe(0);
  });

  it('une ancienne version envoyée en retard n’écrase pas la récente', async () => {
    const a = await device();
    const b = await device();
    vi.setSystemTime(5_000);
    a.days.set({ x: 'ancien' }); // modifié hors ligne, envoyé plus tard
    vi.setSystemTime(9_000);
    b.days.set({ x: 'récent' });
    await b.sync.syncNow();
    await a.sync.syncNow();
    expect(a.days.get()).toEqual({ x: 'récent' });
    expect(server.rows.get('toolbox:days|x').data).toBe('récent');
  });
});
