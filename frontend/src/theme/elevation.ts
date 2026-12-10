import type { ViewStyle } from "react-native";
import type { AppTheme } from "./paperTheme";
import { type ElevationLevel, tokens } from "./tokens";

/** Shadow style for an elevation level, tinted with the theme's shadow color. */
export function elevationStyle(level: ElevationLevel, theme: AppTheme): ViewStyle {
  return { ...tokens.elevation[level], shadowColor: theme.colors.shadow };
}
