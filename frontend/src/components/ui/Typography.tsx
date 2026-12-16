import "@/i18n";
import { type TypographyVariant, tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { Children, type ComponentProps, type ComponentRef, type Ref } from "react";
import { useTranslation } from "react-i18next";
import {
  Platform,
  Text as NativeText,
  TextInput as NativeTextInput,
  type TextProps as NativeTextProps,
  StyleSheet,
  type TextStyle,
} from "react-native";

/**
 * Android adds extra top/bottom font padding by default, which pushes custom
 * fonts (especially Noto Sans Thai) off-center inside buttons, chips and tabs.
 */
const androidMetrics: TextStyle =
  Platform.OS === "android" ? { includeFontPadding: false, textAlignVertical: "center" } : {};

/** Semantic text colors. `default` is the regular on-surface color. */
export type TextTone =
  | "default"
  | "muted"
  | "subtle"
  | "primary"
  | "error"
  | "success"
  | "warning"
  | "inverse";

export interface TextProps extends NativeTextProps {
  /** A step of the type scale (`tokens.typography`). Explicit styles still win. */
  variant?: TypographyVariant;
  /**
   * A semantic color from the theme. Explicit styles still win. Text with a
   * `variant` defaults to the `default` tone.
   */
  tone?: TextTone;
}

/**
 * Pick the font family for a piece of text: Noto Sans Thai for Thai script,
 * JetBrains Mono for purely numeric content (scores, timers, percentages) and
 * Plus Jakarta Sans for everything else. React Native cannot synthesize
 * weights for custom fonts, so the weight is folded into the family name.
 */
function fontStyle(text: string, style: TextStyle | null | undefined, language: string): TextStyle {
  if (style?.fontFamily) return androidMetrics;
  const family = /[฀-๿]/.test(text)
    ? "NotoSansThai"
    : /^\s*[\d.,:%+−/()\s-]+\s*$/.test(text)
      ? "JetBrainsMono"
      : text.trim() || !language.startsWith("th")
        ? "PlusJakartaSans"
        : "NotoSansThai";
  const weight = style?.fontWeight;
  const face =
    weight === "bold" || Number(weight) >= 700
      ? "700Bold"
      : Number(weight) >= 600
        ? "600SemiBold"
        : Number(weight) >= 500
          ? "500Medium"
          : "400Regular";
  return { fontFamily: `${family}_${face}`, fontWeight: "normal", ...androidMetrics };
}

function toneColor(tone: TextTone, colors: ReturnType<typeof useAppTheme>["colors"]): string {
  switch (tone) {
    case "muted":
      return colors.onSurfaceVariant;
    case "subtle":
      return colors.outline;
    case "primary":
      return colors.primary;
    case "error":
      return colors.error;
    case "success":
      return colors.success;
    case "warning":
      return colors.warning;
    case "inverse":
      return colors.onPrimary;
    default:
      return colors.onSurface;
  }
}

export function Text({ children, style, variant, tone, ...props }: TextProps) {
  const { i18n } = useTranslation();
  const { colors } = useAppTheme();
  const text = Children.toArray(children)
    .filter((child) => typeof child === "string" || typeof child === "number")
    .join("");
  const base: TextStyle[] = [];
  if (variant) base.push(tokens.typography[variant]);
  // A variant implies themed text, so it gets the default tone unless one is given.
  if (tone || variant) base.push({ color: toneColor(tone ?? "default", colors) });
  const flat = StyleSheet.flatten([...base, style]);
  return (
    <NativeText {...props} style={[...base, style, fontStyle(text, flat, i18n.language)]}>
      {children}
    </NativeText>
  );
}

/** Instance type of the TextInput (use for refs: `useRef<TextInputHandle>(null)`). */
export type TextInputHandle = ComponentRef<typeof NativeTextInput>;

export type TextInputProps = ComponentProps<typeof NativeTextInput> & {
  // Loosely typed so refs declared with older handle types keep compiling.
  ref?: Ref<TextInputHandle> | Ref<any>;
};

export function TextInput({ style, ...props }: TextInputProps) {
  const { i18n } = useTranslation();
  return (
    <NativeTextInput
      {...props}
      style={[
        style,
        fontStyle(
          props.value || props.defaultValue || props.placeholder || "",
          StyleSheet.flatten(style),
          i18n.language,
        ),
      ]}
    />
  );
}
