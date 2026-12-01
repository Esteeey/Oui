import type { ComponentType } from 'react';
import type { Ionicons } from '@expo/vector-icons';

/**
 * Contrat d'un module de l'app.
 * Pour ajouter un outil :
 *  1. créer `src/modules/<id>/` (données, calculs, carte d'accueil, `module.ts`) ;
 *  2. créer ses écrans dans `src/app/<id>/` (routage par fichiers d'expo-router) ;
 *  3. l'ajouter à `src/modules/registry.ts`.
 * Le reste de l'app (accueil, sauvegarde, export, rappels) le prend en charge automatiquement.
 */
export type ExportTable = { name: string; rows: Record<string, string | number>[] };

export interface AppModule {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  /** 'ready' = utilisable ; 'planned' = affiché comme « bientôt ». */
  status: 'ready' | 'planned';
  description: string;
  /** Route d'entrée du module. */
  href?: string;
  /** Contenu de la carte sur l'accueil (facultatif : sinon titre + description). */
  Card?: ComponentType;
  /** Tableaux proposés à l'export CSV / Excel. */
  exportTables?: () => ExportTable[];
  /** Appelé au démarrage et quand les données changent : reprogrammer les rappels, etc. */
  init?: () => void | Promise<void>;
}
