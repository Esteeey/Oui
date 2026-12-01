import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/**
 * Valeur persistée sous une clé « toolbox:… ».
 * Chaque modification est écrite automatiquement (sauvegarde auto) et notifiée aux écrans abonnés.
 * Toutes les clés créées ici font partie de la sauvegarde complète (export / import JSON).
 */
export const KEY_PREFIX = 'toolbox:';
const all = new Map<string, PersistedStore<unknown>>();

export class PersistedStore<T> {
  private value: T;
  private listeners = new Set<() => void>();
  private loaded = false;
  readonly key: string;

  constructor(key: string, private initial: T, private migrate: (raw: any) => T = (r) => r as T) {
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

  set(next: T | ((prev: T) => T)) {
    this.value = typeof next === 'function' ? (next as (p: T) => T)(this.value) : next;
    this.emit();
    AsyncStorage.setItem(this.key, JSON.stringify(this.value)).catch((e) => console.warn('Écriture impossible', this.key, e));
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

/** Sauvegarde complète : toutes les données de tous les modules. */
export function snapshotAll(): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  all.forEach((s, k) => (out[k] = s.get()));
  return out;
}
export function restoreAll(data: Record<string, unknown>) {
  let n = 0;
  all.forEach((s, k) => {
    if (k in data) {
      s.set(data[k]);
      n++;
    }
  });
  return n;
}
