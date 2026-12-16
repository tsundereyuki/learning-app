import { type ColorToken, tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Circle } from "lucide-react-native";
import type { ComponentProps } from "react";
import { type StyleProp, type TextStyle, View, type ViewStyle } from "react-native";
import { ICON_MAP } from "./iconMap";

/**
 * Icon names. These are Material Community Icons names for historical reasons;
 * every one is drawn with its Lucide equivalent (see iconMap.ts).
 */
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

/** Themed Lucide icon. The only icon component the app should use (no emoji glyphs). */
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
  const Glyph = ICON_MAP[isIconName(name) ? name : FALLBACK_ICON] ?? Circle;
  return (
    <View
      style={[{ width: resolvedSize, height: resolvedSize }, style as StyleProp<ViewStyle>]}
      testID={testID}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? "yes" : "no-hide-descendants"}
    >
      <Glyph
        size={resolvedSize}
        color={resolvedColor}
        strokeWidth={resolvedSize <= 16 ? 2 : 1.75}
      />
    </View>
  );
}
