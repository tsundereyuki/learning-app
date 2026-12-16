import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { BlurView } from "expo-blur";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import { detectLiquidGlass } from "./glassEffect";

/**
 * The three fallback levels of a glass surface:
 *  1. `liquidGlass` - the native iOS liquid glass effect
 *  2. `blur`       - the cross platform `expo-blur` blur view
 *  3. `solid`      - a plain translucent surface (reduced transparency)
 */
export type GlassSurfaceVariant = "liquidGlass" | "blur" | "solid";

export interface GlassSurfaceDecision {
  /** The current platform, e.g. `ios` or `android`. */
  platformOS: string;
  /** Whether the native liquid glass effect is available. */
  liquidGlassAvailable: boolean;
  /** Whether the user asked for reduced transparency. */
  reduceTransparency: boolean;
}

/**
 * Pure selection of the glass level. Kept separate from the component so the
 * fallback order can be verified without rendering.
 */
export function selectGlassSurfaceVariant({
  platformOS,
  liquidGlassAvailable,
  reduceTransparency,
}: GlassSurfaceDecision): GlassSurfaceVariant {
  if (reduceTransparency) return "solid";
  if (platformOS !== "ios") return "solid";
  if (liquidGlassAvailable) return "liquidGlass";
  return "blur";
}

interface GlassSurfaceProps {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  borderRadius?: number;
}

export function GlassSurface({
  children,
  style,
  intensity = 50,
  borderRadius = tokens.radii.xl,
}: GlassSurfaceProps) {
  const theme = useAppTheme();
  const isDark = theme.dark;
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const liquidGlass = useMemo(() => detectLiquidGlass(), []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then((enabled) => {
        if (mounted) setReduceTransparency(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener(
      "reduceTransparencyChanged",
      setReduceTransparency,
    );
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  // Read from the active theme so a custom palette is respected.
  const glassTokens = theme.colors;

  const variant = selectGlassSurfaceVariant({
    platformOS: Platform.OS,
    liquidGlassAvailable: liquidGlass.available,
    reduceTransparency,
  });

  // Material surfaces stay solid off iOS. Liquid Glass and its blur fallback
  // are deliberately iOS-only so Android keeps native Material 3 behavior.
  if (variant === "solid") {
    return (
      <View
        testID="glass-surface-solid"
        style={[
          styles.base,
          {
            shadowColor: glassTokens.shadow,
            borderRadius,
            backgroundColor: glassTokens.glassBackground,
            borderColor: glassTokens.glassBorder,
            borderWidth: 1,
          },
          style,
        ]}
      >
        {children}
      </View>
    );
  }

  // Level 1: native liquid glass on iOS.
  if (variant === "liquidGlass" && liquidGlass.GlassView) {
    const GlassViewComponent = liquidGlass.GlassView;
    return (
      <GlassViewComponent
        colorScheme={isDark ? "dark" : "light"}
        testID="glass-surface-liquid"
        style={[
          styles.base,
          {
            shadowColor: glassTokens.shadow,
            borderRadius,
            borderColor: glassTokens.glassBorder,
            borderWidth: 1,
          },
          style,
        ]}
      >
        {children}
      </GlassViewComponent>
    );
  }

  // Level 2: cross platform blur.
  return (
    <View
      testID="glass-surface-blur"
      style={[
        styles.base,
        styles.overflowHidden,
        {
          shadowColor: glassTokens.shadow,
          borderRadius,
          borderColor: glassTokens.glassBorder,
          borderWidth: 1,
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={isDark ? "dark" : "light"}
        style={StyleSheet.absoluteFill}
      />
      {/* A light tint over the blur keeps text legible without hiding the effect. */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: glassTokens.glassBackground, opacity: 0.6 },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: tokens.elevation.md,
  overflowHidden: {
    overflow: "hidden",
  },
});
