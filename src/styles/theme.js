// Duolingo-inspired vibrant, friendly, tactile design tokens for React Native StyleSheet.
export const colors = {
  // Iconic playful palette
  primary: '#58CC02',
  primaryDark: '#46A302',
  primaryLight: '#E5F9D4',

  secondary: '#1CB0F6',
  secondaryDark: '#1899D6',
  secondaryLight: '#DCF3FE',

  accent: '#FFC800',
  accentDark: '#E5B400',
  accentLight: '#FFF6CC',

  streak: '#FF9600',
  streakDark: '#E08200',
  streakLight: '#FFF0D6',

  purple: '#CE82FF',
  purpleDark: '#A560E8',
  purpleLight: '#F3E5FF',

  danger: '#FF4B4B',
  dangerDark: '#EA2B2B',
  dangerLight: '#FFE5E5',

  success: '#58CC02',
  successLight: '#E5F9D4',

  // Crisp light neutral surfaces
  background: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F7F7',
  border: '#E5E5E5',
  borderDark: '#CECECE',

  text: '#3C3C3C',
  textSecondary: '#777777',
  textMuted: '#AFAFAF',
  textOnPrimary: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const typography = {
  display: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  subheading: { fontSize: 15, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, fontWeight: '500', color: colors.text, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.8 },
};

export const shadows = {
  card: {
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
  },
};

const theme = { colors, spacing, radius, typography, shadows };
export default theme;
