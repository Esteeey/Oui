import type { AppModule } from './types';
import { workHoursModule } from './work-hours/module';

/** Modules à venir : affichés « bientôt » sur l'accueil, à remplacer par leur vrai module une fois développés. */
const planned = (id: string, title: string, icon: AppModule['icon'], description: string): AppModule => ({
  id, title, icon, description, status: 'planned',
});

export const modules: AppModule[] = [
  workHoursModule,
  planned('notes', 'Notes', 'document-text-outline', 'Notes personnelles'),
  planned('todo', 'Tâches', 'checkbox-outline', 'Liste de tâches'),
  planned('calculator', 'Calculatrice', 'calculator-outline', 'Calculs rapides'),
  planned('salary', 'Salaire', 'cash-outline', 'Brut ↔ net, simulations'),
  planned('expenses', 'Dépenses', 'wallet-outline', 'Suivi des dépenses'),
  planned('appointments', 'Rendez-vous', 'calendar-outline', 'Agenda personnel'),
  planned('reminders', 'Rappels', 'notifications-outline', 'Rappels personnalisés'),
  planned('documents', 'Documents', 'folder-outline', 'Stockage de documents'),
  planned('converter', 'Conversions', 'swap-horizontal-outline', 'Unités, devises…'),
  planned('projects', 'Projets', 'rocket-outline', 'Suivi de projets perso'),
];

export const getModule = (id: string) => modules.find((m) => m.id === id);
