import type { MaterialType } from "@/api/types";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { materialTypeColors, materialTypeIconName } from "../materialDisplay";

interface MaterialTypeIconProps {
  type: MaterialType;
  /** Outer tile size in points. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Rounded tile with the icon of a material type, tinted by type. */
export function MaterialTypeIcon({ type, size = 44, style }: MaterialTypeIconProps) {
  const theme = useAppTheme();
  const colors = materialTypeColors(theme, type);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size >= 48 ? tokens.radii.lg : tokens.radii.md,
          backgroundColor: colors.bg,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <MaterialCommunityIcons
        name={materialTypeIconName(type)}
        size={Math.round(size * 0.5)}
        color={colors.text}
      />
    </View>
  );
}
