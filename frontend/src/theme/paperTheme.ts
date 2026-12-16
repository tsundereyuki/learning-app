import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { type ColorToken, tokens } from "./tokens";

export type AppTheme = MD3Theme & {
  colors: MD3Theme["colors"] & Record<ColorToken, string>;
};

function createAppTheme(base: MD3Theme, palette: Record<ColorToken, string>): AppTheme {
  return {
    ...base,
    colors: {
      ...base.colors,
      ...palette,
      backdrop: palette.scrim,
      surfaceDisabled: palette.surfaceVariant,
      onSurfaceDisabled: palette.outline,
    },
    roundness: tokens.radii.md,
  };
}

export const lightPaperTheme = createAppTheme(MD3LightTheme, tokens.colors.light);
export const darkPaperTheme = createAppTheme(MD3DarkTheme, tokens.colors.dark);
