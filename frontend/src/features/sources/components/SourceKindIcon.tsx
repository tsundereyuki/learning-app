import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { sourceKindIconName } from "../sourceDisplay";

interface SourceKindIconProps {
  kind: string;
  /** Edge length of the rounded tile. */
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** Rounded tile showing the icon for a source kind (photos, PDF, Word, text). */
export function SourceKindIcon({ kind, size = 48, style }: SourceKindIconProps) {
  const { colors } = useAppTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: size,
          height: size,
          borderRadius: size >= 48 ? tokens.radii.md : tokens.radii.sm,
          backgroundColor: colors.primaryContainer,
          alignItems: "center",
          justifyContent: "center",
        },
        style,
      ]}
    >
      <MaterialCommunityIcons
        name={sourceKindIconName(kind)}
        size={Math.round(size * 0.5)}
        color={colors.onPrimaryContainer}
      />
    </View>
  );
}
