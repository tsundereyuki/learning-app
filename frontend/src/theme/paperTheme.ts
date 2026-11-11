import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from "react-native-paper";
import { tokens } from "./tokens";

export type AppTheme = MD3Theme & {
  colors: MD3Theme["colors"] & Record<keyof typeof tokens.colors.light, string>;
};

function createAppTheme(
  base: MD3Theme,
  palette: Record<keyof typeof tokens.colors.light, string>,
): AppTheme {
  return { ...base, colors: { ...base.colors, ...palette }, roundness: 24 };
}

export const lightPaperTheme = createAppTheme(MD3LightTheme, tokens.colors.light);
export const darkPaperTheme = createAppTheme(MD3DarkTheme, tokens.colors.dark);
