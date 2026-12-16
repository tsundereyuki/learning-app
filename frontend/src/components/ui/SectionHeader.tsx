import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { GhostButton } from "./Buttons";

interface SectionHeaderProps {
  title: string;
  /** Optional supporting text below the title. */
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Heading of a content section, with an optional "View all"-style action. */
export function SectionHeader({
  title,
  description,
  actionLabel,
  onAction,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.text}>
        <Text variant="subtitle" accessibilityRole="header">
          {title}
        </Text>
        {description ? (
          <Text variant="bodySmall" tone="muted">
            {description}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <GhostButton label={actionLabel} onPress={onAction} size="sm" style={styles.action} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.md,
    marginBottom: tokens.spacing.md,
  },
  text: { flex: 1, gap: tokens.spacing.xxs },
  action: { paddingHorizontal: tokens.spacing.sm },
});
