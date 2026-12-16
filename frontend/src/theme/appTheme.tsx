import { type ReactNode, createContext, useContext } from "react";
import { type ColorToken, tokens } from "./tokens";

/** The app theme: the shadcn "neutral" palette shared with the Tailwind classes in global.css. */
export interface AppTheme {
  dark: boolean;
  colors: Record<ColorToken, string>;
}

export const lightTheme: AppTheme = { dark: false, colors: tokens.colors.light };
export const darkTheme: AppTheme = { dark: true, colors: tokens.colors.dark };

const ThemeContext = createContext<AppTheme>(lightTheme);

export function AppThemeProvider({ theme, children }: { theme: AppTheme; children: ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  return useContext(ThemeContext);
}
