import "@/i18n";
import { Children, type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import {
  Text as NativeText,
  TextInput as NativeTextInput,
  StyleSheet,
  type TextProps,
  type TextStyle,
} from "react-native";

function fontStyle(text: string, style: TextStyle | null | undefined, language: string): TextStyle {
  if (style?.fontFamily) return {};
  const family = /[\u0E00-\u0E7F]/.test(text)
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
  return { fontFamily: `${family}_${face}`, fontWeight: "normal" };
}

export function Text({ children, style, ...props }: TextProps) {
  const { i18n } = useTranslation();
  const text = Children.toArray(children)
    .filter((child) => typeof child === "string" || typeof child === "number")
    .join("");
  return (
    <NativeText
      {...props}
      style={[style, fontStyle(text, StyleSheet.flatten(style), i18n.language)]}
    >
      {children}
    </NativeText>
  );
}

export function TextInput({ style, ...props }: ComponentProps<typeof NativeTextInput>) {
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
