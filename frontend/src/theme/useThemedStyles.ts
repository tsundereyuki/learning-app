import { useMemo } from "react";
import type { AppTheme } from "./paperTheme";

/** Rebuild styles when the theme changes, rather than on every screen render. */
export function useThemedStyles<T>(factory: (theme: AppTheme) => T, theme: AppTheme): T {
  return useMemo(() => factory(theme), [factory, theme]);
}
