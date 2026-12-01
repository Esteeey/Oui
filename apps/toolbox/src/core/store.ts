import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Valeur persistée sous une clé « toolbox:… ».
 * Chaque modification est écrite automatiquement sur l'appareil et notifiée aux écrans abonnés.
 * `sync` indique comment la valeur est synchronisée avec la base en ligne :
 *  - 'map' : objet { id: élément }, chaque élément est un enregistrement séparé (ex. une journée) ;
 *  - 'doc' : la valeur entière est un seul enregistrement (ex. des réglages) ;
 *  - false : jamais envoyée (données propres à l'appareil).
 */
export const KEY_PREFIX = 'toolbox:';
export type SyncKind = 'map' | 'doc' | false;
type ChangeHook = (store: PersistedStore<unknown>, prev: unknown, next: unknown) => void;

const all = new Map<string, PersistedStore<unknown>>();
const changeHooks = new Set<ChangeHook>();
export const onLocalChange = (fn: ChangeHook) => (changeHooks.add(fn), () => changeHooks.delete(fn));

export class PersistedStore<T> {
  private value: T;
  private listeners = new Set<() => void>();
  private loaded = false;
  readonly key: string;

  constructor(
    key: string,
    private initial: T,
    private migrate: (raw: any) => T = (r) => r as T,
    readonly sync: SyncKind = 'doc',
  ) {
    this.key = KEY_PREFIX + key;
    this.value = initial;
    all.set(this.key, this as PersistedStore<unknown>);
  }

  async load() {
    if (this.loaded) return;
    try {
      const raw = await AsyncStorage.getItem(this.key);
      if (raw != null) this.value = this.migrate(JSON.parse(raw));
    } catch (e) {
      console.warn('Lecture impossible', this.key, e);
    }
    this.loaded = true;
    this.emit();
  }

  get = () => this.value;

  /** `fromRemote` : la valeur vient de la base en ligne, on ne la renvoie pas. */
  set(next: T | ((prev: T) => T), fromRemote = false) {
    const prev = this.value;
    this.value = typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
    if (fromRemote) this.value = this.migrate(this.value);
    this.emit();
    AsyncStorage.setItem(this.key, JSON.stringify(this.value)).catch((e) => console.warn('Écriture impossible', this.key, e));
    if (!fromRemote) changeHooks.forEach((h) => h(this as PersistedStore<unknown>, prev, this.value));
  }

  reset() {
    this.set(this.initial);
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

export function useStore<T>(store: PersistedStore<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

export const loadAllStores = () => Promise.all([...all.values()].map((s) => s.load()));
export const getStore = (key: string) => all.get(key);
export const syncedStores = () => [...all.values()].filter((s) => s.sync);

/** Sauvegarde complète : toutes les données de tous les modules. */
export function snapshotAll(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  all.forEach((s, k) => s.sync !== false && (out[k] = s.get()));
  return out;
}
export function restoreAll(data: Record<string, unknown>) {
  let n = 0;
  all.forEach((s, k) => {
    if (k in data && s.sync !== false) {
      s.set(data[k]);
      n++;
    }
  });
  return n;
}
