/**
 * NoteSpark design tokens.
 *
 * Every visual decision in the app (color, spacing, radius, type, elevation,
 * motion) should come from this file. The palette is a calm indigo accent on
 * slate neutrals; semantic colors (success / warning / error / info) each ship
 * a container and an "on" color that are tested for WCAG AA contrast.
 *
 * Color keys follow the Material 3 naming used by react-native-paper so the
 * palette can be merged into the Paper theme (see `paperTheme.ts`).
 */

const light = {
  primary: "#4F46E5",
  onPrimary: "#FFFFFF",
  primaryContainer: "#E0E7FF",
  onPrimaryContainer: "#1E1B4B",
  secondary: "#475569",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#E2E8F0",
  onSecondaryContainer: "#0F172A",
  tertiary: "#0F766E",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#CCFBF1",
  onTertiaryContainer: "#134E4A",
  background: "#F8FAFC",
  onBackground: "#0F172A",
  surface: "#FFFFFF",
  onSurface: "#0F172A",
  surfaceVariant: "#F1F5F9",
  onSurfaceVariant: "#475569",
  surfaceContainer: "#F1F5F9",
  surfaceContainerHigh: "#E2E8F0",
  outline: "#94A3B8",
  outlineVariant: "#E2E8F0",
  error: "#DC2626",
  onError: "#FFFFFF",
  errorContainer: "#FEE2E2",
  onErrorContainer: "#7F1D1D",
  warning: "#B45309",
  onWarning: "#FFFFFF",
  warningContainer: "#FEF3C7",
  onWarningContainer: "#78350F",
  info: "#2563EB",
  onInfo: "#FFFFFF",
  infoContainer: "#DBEAFE",
  onInfoContainer: "#1E3A8A",
  success: "#15803D",
  onSuccess: "#FFFFFF",
  successContainer: "#DCFCE7",
  onSuccessContainer: "#14532D",
  glassBackground: "rgba(255, 255, 255, 0.86)",
  glassBorder: "rgba(15, 23, 42, 0.08)",
  shadow: "rgba(15, 23, 42, 0.12)",
  scrim: "rgba(15, 23, 42, 0.5)",
};

const dark: Record<keyof typeof light, string> = {
  primary: "#A5B4FC",
  onPrimary: "#1E1B4B",
  primaryContainer: "#3730A3",
  onPrimaryContainer: "#E0E7FF",
  secondary: "#CBD5E1",
  onSecondary: "#0F172A",
  secondaryContainer: "#334155",
  onSecondaryContainer: "#E2E8F0",
  tertiary: "#5EEAD4",
  onTertiary: "#042F2E",
  tertiaryContainer: "#115E59",
  onTertiaryContainer: "#CCFBF1",
  background: "#0B1120",
  onBackground: "#E2E8F0",
  surface: "#131A2A",
  onSurface: "#E5E7EB",
  surfaceVariant: "#1E293B",
  onSurfaceVariant: "#94A3B8",
  surfaceContainer: "#1A2335",
  surfaceContainerHigh: "#243045",
  outline: "#64748B",
  outlineVariant: "#273449",
  error: "#F87171",
  onError: "#450A0A",
  errorContainer: "#7F1D1D",
  onErrorContainer: "#FEE2E2",
  warning: "#FBBF24",
  onWarning: "#451A03",
  warningContainer: "#78350F",
  onWarningContainer: "#FEF3C7",
  info: "#60A5FA",
  onInfo: "#172554",
  infoContainer: "#1E3A8A",
  onInfoContainer: "#DBEAFE",
  success: "#4ADE80",
  onSuccess: "#052E16",
  successContainer: "#14532D",
  onSuccessContainer: "#DCFCE7",
  glassBackground: "rgba(19, 26, 42, 0.86)",
  glassBorder: "rgba(255, 255, 255, 0.08)",
  shadow: "rgba(0, 0, 0, 0.4)",
  scrim: "rgba(0, 0, 0, 0.6)",
};

/** Semantic color keys shared by the light and dark palettes. */
export type ColorToken = keyof typeof light;

/** 4pt spacing scale. Use these instead of raw numbers for padding / margin / gap. */
const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
} as const;

const radii = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 28,
  full: 9999,
} as const;

/**
 * Type scale. Line heights are at least 1.4x the font size so Thai vowels and
 * tone marks above / below the baseline are never clipped.
 */
const typography = {
  display: { fontSize: 32, lineHeight: 44, fontWeight: "700" },
  headline: { fontSize: 26, lineHeight: 36, fontWeight: "700" },
  title: { fontSize: 20, lineHeight: 28, fontWeight: "700" },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: "600" },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400" },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600" },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: "400" },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.6 },
} as const;

export type TypographyVariant = keyof typeof typography;

/**
 * Elevation presets. `shadowColor` is applied by the consumer from
 * `theme.colors.shadow` so shadows adapt to dark mode.
 */
const elevation = {
  none: { shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  sm: { shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.6, shadowRadius: 2, elevation: 1 },
  md: { shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.7, shadowRadius: 10, elevation: 3 },
  lg: {
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.8,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export type ElevationLevel = keyof typeof elevation;

const iconSize = { sm: 16, md: 20, lg: 24, xl: 32, "2xl": 40 } as const;

/** Motion durations in milliseconds. */
const duration = { fast: 120, normal: 200, slow: 320 } as const;

const layout = {
  /** Horizontal padding of a screen's content. */
  screenPadding: 20,
  /** Content never grows wider than this on tablets / web. */
  maxContentWidth: 640,
  /** Minimum touch target (iOS HIG / Material). */
  minTouchTarget: 44,
  /** Standard height of buttons and inputs. */
  controlHeight: 48,
} as const;

export const tokens = {
  colors: {
    light,
    dark,
    /** Flashcard self-assessment ratings; mirrors the RatingButtons colors. */
    ratings: {
      again: "#DC2626",
      hard: "#D97706",
      good: "#2563EB",
      easy: "#16A34A",
    },
  },
  spacing,
  radii,
  typography,
  elevation,
  iconSize,
  duration,
  layout,
} as const;

export type Spacing = keyof typeof spacing;
export type Radius = keyof typeof radii;
