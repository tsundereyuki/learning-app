/**
 * NoteSpark design tokens.
 *
 * The palette is the shadcn/ui "neutral" theme used by React Native Reusables
 * (see src/global.css, which holds the same values for Tailwind classes).
 * Color is reserved for status: error / warning / success. Keys keep their
 * older Material-style names so the StyleSheet-based screens need no changes.
 */

const light = {
  primary: "#171717",
  onPrimary: "#FAFAFA",
  primaryContainer: "#F5F5F5",
  onPrimaryContainer: "#171717",
  secondary: "#525252",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#F5F5F5",
  onSecondaryContainer: "#171717",
  tertiary: "#404040",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#F5F5F5",
  onTertiaryContainer: "#171717",
  background: "#FFFFFF",
  onBackground: "#0A0A0A",
  surface: "#FFFFFF",
  onSurface: "#0A0A0A",
  surfaceVariant: "#F5F5F5",
  onSurfaceVariant: "#737373",
  surfaceContainer: "#FAFAFA",
  surfaceContainerHigh: "#F0F0F0",
  outline: "#A3A3A3",
  outlineVariant: "#E5E5E5",
  error: "#DC2626",
  onError: "#FFFFFF",
  errorContainer: "#FEF2F2",
  onErrorContainer: "#7F1D1D",
  warning: "#8A5A00",
  onWarning: "#FFFFFF",
  warningContainer: "#F7F0E1",
  onWarningContainer: "#4D3200",
  info: "#404040",
  onInfo: "#FFFFFF",
  infoContainer: "#F5F5F5",
  onInfoContainer: "#171717",
  success: "#2E6B3A",
  onSuccess: "#FFFFFF",
  successContainer: "#E8F1E9",
  onSuccessContainer: "#163A1D",
  glassBackground: "rgba(255, 255, 255, 0.94)",
  glassBorder: "rgba(0, 0, 0, 0.08)",
  shadow: "rgba(0, 0, 0, 0.08)",
  scrim: "rgba(0, 0, 0, 0.5)",
};

const dark: Record<keyof typeof light, string> = {
  primary: "#FAFAFA",
  onPrimary: "#171717",
  primaryContainer: "#262626",
  onPrimaryContainer: "#FAFAFA",
  secondary: "#A3A3A3",
  onSecondary: "#111111",
  secondaryContainer: "#262626",
  onSecondaryContainer: "#FAFAFA",
  tertiary: "#D4D4D4",
  onTertiary: "#111111",
  tertiaryContainer: "#262626",
  onTertiaryContainer: "#FAFAFA",
  background: "#0A0A0A",
  onBackground: "#FAFAFA",
  surface: "#171717",
  onSurface: "#FAFAFA",
  surfaceVariant: "#262626",
  onSurfaceVariant: "#A3A3A3",
  surfaceContainer: "#141414",
  surfaceContainerHigh: "#202020",
  outline: "#737373",
  outlineVariant: "#262626",
  error: "#EF4444",
  onError: "#2B0606",
  errorContainer: "#2A1010",
  onErrorContainer: "#FECACA",
  warning: "#E0B865",
  onWarning: "#2A1C00",
  warningContainer: "#33280F",
  onWarningContainer: "#F3E6C8",
  info: "#D4D4D4",
  onInfo: "#111111",
  infoContainer: "#262626",
  onInfoContainer: "#FAFAFA",
  success: "#8FC79A",
  onSuccess: "#0D2612",
  successContainer: "#18301C",
  onSuccessContainer: "#D9EEDC",
  glassBackground: "rgba(10, 10, 10, 0.94)",
  glassBorder: "rgba(255, 255, 255, 0.08)",
  shadow: "rgba(0, 0, 0, 0.5)",
  scrim: "rgba(0, 0, 0, 0.65)",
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
  sm: 6,
  md: 8,
  lg: 10,
  xl: 14,
  "2xl": 18,
  "3xl": 22,
  full: 9999,
} as const;

/**
 * Type scale. Line heights are at least 1.4x the font size so Thai vowels and
 * tone marks above / below the baseline are never clipped.
 */
const typography = {
  display: { fontSize: 32, lineHeight: 44, fontWeight: "700", letterSpacing: -0.6 },
  headline: { fontSize: 26, lineHeight: 36, fontWeight: "700", letterSpacing: -0.4 },
  title: { fontSize: 20, lineHeight: 28, fontWeight: "600", letterSpacing: -0.2 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: "600" },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "400" },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: "600" },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: "400" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  caption: { fontSize: 12, lineHeight: 18, fontWeight: "400" },
  overline: { fontSize: 11, lineHeight: 16, fontWeight: "600", letterSpacing: 1 },
} as const;

export type TypographyVariant = keyof typeof typography;

/**
 * Elevation presets. `shadowColor` is applied by the consumer from
 * `theme.colors.shadow` so shadows adapt to dark mode.
 */
const elevation = {
  none: { shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  sm: { shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.7, shadowRadius: 6, elevation: 1 },
  md: { shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.9, shadowRadius: 16, elevation: 2 },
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
  controlHeight: 44,
} as const;

export const tokens = {
  colors: {
    light,
    dark,
    /** Flashcard self-assessment ratings; mirrors the RatingButtons colors. */
    ratings: {
      again: "#C62828",
      hard: "#8A5A00",
      good: "#3D3D3D",
      easy: "#2E6B3A",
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
