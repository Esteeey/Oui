import { PersistedStore } from './store';

/** Personnalisation de l'accueil : ordre des cartes, cartes masquées, modules « bientôt » visibles ou non. */
export interface DashboardPrefs {
  order: string[];
  hidden: string[];
  showPlanned: boolean;
}
export const dashboardStore = new PersistedStore<DashboardPrefs>('core:dashboard', { order: [], hidden: [], showPlanned: true }, (r) => ({
  order: [], hidden: [], showPlanned: true, ...r,
}));

/** Ids ordonnés : ordre choisi d'abord, nouveaux modules ensuite (dans l'ordre du registre). */
export function orderedIds(all: string[], order: string[]) {
  return [...order.filter((id) => all.includes(id)), ...all.filter((id) => !order.includes(id))];
}
export function move(all: string[], id: string, dir: -1 | 1) {
  dashboardStore.set((p) => {
    const ids = orderedIds(all, p.order);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return p;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    return { ...p, order: ids };
  });
}
