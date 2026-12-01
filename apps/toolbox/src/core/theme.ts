/** Palette sombre unique de l'app. Tous les écrans lisent ces jetons, jamais de couleur en dur. */
export const colors = {
  bg: '#0B0C0F',
  surface: '#15171C',
  surfaceHigh: '#1E2128',
  border: '#262A33',
  text: '#F2F3F5',
  textMuted: '#9AA0AB',
  textFaint: '#646A75',
  accent: '#7C9CFF',
  accentSoft: '#1D2540',
  success: '#5BD69A',
  warning: '#F2B65A',
  danger: '#FF6B6B',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20 } as const;
export const font = { small: 13, body: 15, title: 17, h2: 22, h1: 30, big: 40 } as const;
