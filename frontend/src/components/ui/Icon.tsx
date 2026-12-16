import { type ColorToken, tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { StyleProp, TextStyle } from "react-native";

/** Every glyph name of the app's icon set (Material Community Icons). */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Fallback used when a caller passes something that is not a known glyph. */
const FALLBACK_ICON: IconName = "circle-outline";

/** True when `name` is a glyph of the icon set. */
export function isIconName(name: unknown): name is IconName {
  return (
    typeof name === "string" &&
    Object.prototype.hasOwnProperty.call(MaterialCommunityIcons.glyphMap ?? {}, name)
  );
}

export interface IconProps {
  name: IconName;
  /** A size from `tokens.iconSize` or a number of points. Defaults to `md` (20). */
  size?: keyof typeof tokens.iconSize | number;
  /** A theme color key (e.g. `primary`) or a raw color. Defaults to `onSurfaceVariant`. */
  color?: ColorToken | (string & {});
  style?: StyleProp<TextStyle>;
  /** Icons are decorative by default; give a label to expose one to screen readers. */
  accessibilityLabel?: string;
  testID?: string;
}

/** Themed icon. The only icon component the app should use (no emoji glyphs). */
export function Icon({
  name,
  size = "md",
  color = "onSurfaceVariant",
  style,
  accessibilityLabel,
  testID,
}: IconProps) {
  const { colors } = useAppTheme();
  const resolvedSize = typeof size === "number" ? size : tokens.iconSize[size];
  const resolvedColor = (colors as Record<string, string>)[color] ?? color;
  return (
    <MaterialCommunityIcons
      name={isIconName(name) ? name : FALLBACK_ICON}
      size={resolvedSize}
      color={resolvedColor}
      style={style}
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? "yes" : "no-hide-descendants"}
    />
  );
}
