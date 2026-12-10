// Palette proposée dans le cahier des charges (slide 5) :
// vert profond, vert, vert clair, accent orange, fond blanc / ivoire.
export const colors = {
  primaryDark: '#14532D',
  primary: '#1E7B3A',
  primarySoft: '#E8F3E4',
  accent: '#F28C28',
  accentSoft: '#FDEBD8',
  background: '#FBFAF5', // ivoire
  surface: '#FFFFFF',
  text: '#16231B',
  textMuted: '#6B7A70',
  border: '#E4E8E1',
  danger: '#C0392B',
  dangerSoft: '#FBE5E2',
  warning: '#B7791F',
  warningSoft: '#FCF1DC',
  info: '#2563EB',
  infoSoft: '#E3ECFD',
  disabled: '#B9C2BC',
};

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  h1: { fontSize: 26, fontWeight: '700' as const, color: colors.text },
  h2: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  h3: { fontSize: 17, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.textMuted },
  tiny: { fontSize: 11, color: colors.textMuted },
};

export const shadow = {
  shadowColor: '#14532D',
  shadowOpacity: 0.06,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};
