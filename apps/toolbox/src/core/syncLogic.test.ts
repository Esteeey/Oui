import { describe, expect, it } from 'vitest';
import { applyRow, changedIds, itemIds, remoteWins } from './syncLogic';

const row = (id: string, data: unknown, updated_at: number, deleted = false) => ({ store: 's', id, data, deleted, updated_at });

describe('synchronisation', () => {
  it('détecte les éléments ajoutés, modifiés et supprimés', () => {
    expect(changedIds('map', { a: 1, b: { x: 1 }, c: 3 }, { a: 1, b: { x: 2 }, d: 4 }).sort()).toEqual(['b', 'c', 'd']);
    expect(changedIds('doc', { r: 1 }, { r: 1 })).toEqual([]);
    expect(changedIds('doc', { r: 1 }, { r: 2 })).toEqual(['_']);
    expect(changedIds(false, 1, 2)).toEqual([]);
    expect(itemIds('map', { a: 1, b: 2 })).toEqual(['a', 'b']);
  });
  it('applique ajout, modification et suppression venues d’un autre appareil', () => {
    let v: unknown = { a: 1 };
    v = applyRow('map', v, row('b', 2, 10));
    v = applyRow('map', v, row('a', 5, 10));
    expect(v).toEqual({ a: 5, b: 2 });
    expect(applyRow('map', v, row('a', null, 11, true))).toEqual({ b: 2 });
    expect(applyRow('doc', { x: 1 }, row('_', { x: 2 }, 3))).toEqual({ x: 2 });
  });
  it('la modification la plus récente gagne', () => {
    expect(remoteWins(row('a', 1, 100), 50)).toBe(true);
    expect(remoteWins(row('a', 1, 100), 200)).toBe(false);
    expect(remoteWins(row('a', 1, 100), undefined)).toBe(true);
    expect(remoteWins(row('a', 1, 5), 1)).toBe(true); // données locales « adoptées » à la 1re connexion
  });
});
