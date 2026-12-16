import { Separator } from "@/components/reusables/ui/separator";
import { type Spacing, tokens } from "@/theme/tokens";
import type { StyleProp, ViewStyle } from "react-native";

interface DividerProps {
  /** Vertical space around the line. */
  spacing?: Spacing;
  /** Left inset, e.g. to align with list item text. */
  inset?: number;
  style?: StyleProp<ViewStyle>;
}

/** A hairline separator (Reusables `Separator`). */
export function Divider({ spacing = "none", inset = 0, style }: DividerProps) {
  return (
    <Separator
      decorative
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { marginVertical: tokens.spacing[spacing], marginLeft: inset, alignSelf: "stretch" },
        style,
      ]}
    />
  );
}
