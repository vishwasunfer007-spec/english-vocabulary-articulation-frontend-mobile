// Hybrid Neumorphism + Glassmorphism (Frosted Soft UI) Mobile Theme
// Official Brand Palette: Royal Blue (#0088FF), Sky Cyan (#00A8F3),
// Bookmark Gold (#FFB703), Deep Navy (#0A1D4E), Soft Ice Blue (#E6EEF8)
export const colors = {
  // Primary — Brand Royal Blue
  primary: '#0088FF',
  primaryDark: '#005EC4',
  primaryLight: 'rgba(227, 242, 255, 0.85)',

  // Secondary — Brand Sky Cyan
  secondary: '#00A8F3',
  secondaryDark: '#0080C2',
  secondaryLight: 'rgba(216, 241, 255, 0.82)',

  // Accent — Brand Bookmark Gold
  accent: '#FFB703',
  accentDark: '#D99300',
  accentLight: 'rgba(255, 243, 204, 0.88)',

  // Streak / Highlight
  streak: '#FF9E00',
  streakDark: '#CC7A00',
  streakLight: 'rgba(255, 240, 209, 0.88)',

  // Complementary soft royal violet
  purple: '#5B6CFF',
  purpleDark: '#3E4BD1',
  purpleLight: 'rgba(229, 233, 255, 0.85)',

  // Semantic feedback
  danger: '#E63946',
  dangerDark: '#C12734',
  dangerLight: 'rgba(252, 230, 232, 0.9)',

  success: '#16A34A',
  successLight: 'rgba(220, 252, 231, 0.88)',

  // Pure #FFFFFF white canvas with soft frosted Glass + Neumorphic surfaces
  background: '#FFFFFF',
  surface: 'rgba(255, 255, 255, 0.88)',
  surfaceSolid: '#FFFFFF',
  surfaceAlt: 'rgba(241, 246, 253, 0.90)',
  glassSurface: 'rgba(255, 255, 255, 0.78)',
  glassBorder: 'rgba(218, 232, 248, 0.95)',
  glassBlue: 'rgba(0, 136, 255, 0.92)',
  neuHighlight: '#FFFFFF',
  neuShadow: '#C2D3E8',
  neuShadowSoft: 'rgba(182, 200, 224, 0.72)',
  border: 'rgba(218, 231, 246, 0.95)',
  borderDark: '#B8CBE2',

  // Deep Navy text matching logo wordmark & mic
  text: '#0A1D4E',
  textSecondary: '#3E547D',
  textMuted: '#6E83A6',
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
  sm: 12,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999,
};

export const typography = {
  display: { fontSize: 28, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  title: { fontSize: 22, fontWeight: '800', color: colors.text },
  heading: { fontSize: 18, fontWeight: '700', color: colors.text },
  subheading: { fontSize: 15, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, fontWeight: '500', color: colors.text, lineHeight: 22 },
  caption: { fontSize: 13, fontWeight: '500', color: colors.textSecondary, lineHeight: 18 },
  label: { fontSize: 12, fontWeight: '800', color: colors.textMuted, letterSpacing: 0.7 },
};

// Hybrid Neumorphism + Glassmorphism presets (cross-platform iOS & Android)
export const shadows = {
  // Primary frosted glass + soft raised Neumorphic card
  card: {
    backgroundColor: colors.surface,
    borderTopWidth: 1.2,
    borderLeftWidth: 1.2,
    borderRightWidth: 1.2,
    borderBottomWidth: 2,
    borderTopColor: 'rgba(232, 241, 252, 0.95)',
    borderLeftColor: 'rgba(232, 241, 252, 0.95)',
    borderRightColor: 'rgba(212, 226, 244, 0.9)',
    borderBottomColor: colors.neuShadowSoft,
    shadowColor: '#8DA8C9',
    shadowOffset: { width: 3, height: 7 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 4,
  },
  // Small frosted raised control (pills, audio circles, chips)
  raisedSm: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1.5,
    borderTopColor: 'rgba(230, 240, 252, 0.95)',
    borderLeftColor: 'rgba(230, 240, 252, 0.95)',
    borderRightColor: 'rgba(212, 226, 244, 0.9)',
    borderBottomColor: colors.neuShadowSoft,
    shadowColor: '#91ABCC',
    shadowOffset: { width: 2, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 7,
    elevation: 3,
  },
  // Recessed frosted well (inputs, progress tracks, info boxes)
  inset: {
    backgroundColor: colors.surfaceAlt,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.2,
    borderBottomWidth: 1.2,
    borderTopColor: 'rgba(162, 185, 214, 0.72)',
    borderLeftColor: 'rgba(162, 185, 214, 0.65)',
    borderRightColor: 'rgba(255, 255, 255, 0.85)',
    borderBottomColor: 'rgba(255, 255, 255, 0.92)',
  },
  // Extra-sheer glass panel (hero overlays, floating tab bar)
  glass: {
    backgroundColor: colors.glassSurface,
    borderWidth: 1.4,
    borderColor: colors.glassBorder,
    shadowColor: '#6E8EB5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 16,
    elevation: 7,
  },
};

const theme = { colors, spacing, radius, typography, shadows };
export default theme;
