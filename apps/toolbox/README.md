# Toolbox

Application personnelle multifonction (Expo : Android + web/iPhone). Indépendante de Qu1z.

## Lancer

```bash
# depuis la racine du dépôt (une fois) :
npx -y pnpm@10.28.0 install
cd apps/toolbox
node ../../node_modules/expo/bin/cli start          # Expo Go sur Android (QR code)
node ../../node_modules/expo/bin/cli start --web    # navigateur
node ../../node_modules/vitest/vitest.mjs run       # tests des calculs et rappels
node ../../node_modules/typescript/bin/tsc --noEmit -p .
```

### Installer sur Android (APK)

Avec ton compte Expo (gratuit) : `npx eas-cli build -p android --profile preview` dans `apps/toolbox`,
puis ouvre le lien de l'APK sur le téléphone. Les rappels fonctionnent app fermée.

### Version web (iPhone)

`node ../../node_modules/expo/bin/cli export --platform web` produit `dist/`, à héberger sur n'importe quel
hébergement statique (Netlify, Cloudflare Pages, Vercel… avec redirection de toutes les routes vers `index.html`).
Sur iPhone : Safari → Partager → « Sur l'écran d'accueil ». Les données web restent dans ce navigateur ;
utilise Réglages → Sauvegarde / Restaurer pour passer des données d'un appareil à l'autre.

## Base de données en ligne (Supabase)

1. Créer un projet gratuit sur supabase.com.
2. SQL Editor → coller `supabase/schema.sql` → Run (table `toolbox_records`, sécurité par utilisateur).
3. Authentication → Sign In / Providers → Email activé (connexion e-mail + mot de passe).
4. Copier `.env.example` en `.env` et y mettre l'URL du projet et la clé `anon` (Project Settings → API).
5. Relancer l'app (ou refaire le build). Réglages → Compte et synchronisation → Créer mon compte.

Fonctionnement : les données restent aussi sur l'appareil (l'app marche hors ligne). Chaque élément
(une journée, les réglages d'un module…) est une ligne de `toolbox_records` ; les modifications partent
2 s après, et celles des autres appareils sont récupérées au démarrage, au retour dans l'app et chaque minute.
En cas de modification sur deux appareils, la plus récente gagne. Un nouveau module en profite automatiquement
dès que ses données utilisent `PersistedStore` (`'map'` pour une liste d'éléments, `'doc'` pour un bloc).

## Architecture

```
src/
  app/                 écrans (routage par fichiers expo-router)
    index.tsx          accueil : tableau de bord en cartes
    settings.tsx       réglages généraux : accueil, export Excel, sauvegarde / restauration
    work-hours/        écrans du module Heures (vue semaine, saisie, historique, réglages)
  core/                socle commun : stockage auto-sauvegardé, notifications, export, dates, thème
  ui/                  composants (Screen, Card, Field, Button…)
  modules/
    types.ts           contrat d'un module
    registry.ts        liste des modules (prêts et à venir)
    work-hours/        données, calculs (testés), rappels, carte d'accueil
```

### Ajouter un module

1. `src/modules/<id>/` : ses données (`new PersistedStore('<id>:…', valeurParDéfaut)`), sa logique, sa carte d'accueil, et `module.ts` qui exporte un `AppModule`.
2. `src/app/<id>/` : ses écrans.
3. Dans `registry.ts`, remplacer la ligne `planned('<id>', …)` par le module.

Sauvegarde automatique, sauvegarde/restauration JSON, export Excel global et carte d'accueil sont alors pris en charge sans autre modification.

## Calcul des heures (réglable)

- Semaine du lundi au dimanche. Au-delà de 35 h : heures sup ; les 8 premières à +25 %, les suivantes à +50 %.
- Les heures sup saisies à la main dans une journée sont toujours des heures sup.
- Mois : chaque jour garde la répartition de sa semaine (semaines à cheval sur deux mois comprises).
- Net estimé = brut × (1 − charges), 22 % par défaut.
- Rappel aux jours travaillés à l'heure choisie, puis relances (2 × toutes les 60 min par défaut) tant que la journée n'est pas saisie.
