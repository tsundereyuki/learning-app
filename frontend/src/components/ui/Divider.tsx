import { type Spacing, tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

interface DividerProps {
  /** Vertical space around the line. */
  spacing?: Spacing;
  /** Left inset, e.g. to align with list item text. */
  inset?: number;
  style?: StyleProp<ViewStyle>;
}

export function Divider({ spacing = "none", inset = 0, style }: DividerProps) {
  const { colors } = useAppTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.line,
        {
          backgroundColor: colors.outlineVariant,
          marginVertical: tokens.spacing[spacing],
          marginLeft: inset,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  line: { height: StyleSheet.hairlineWidth * 2, alignSelf: "stretch" },
});
