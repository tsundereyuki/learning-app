import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { StyleSheet, View } from "react-native";
import type { BadgeColors } from "../sourceDisplay";

interface StatusBadgeProps {
  label: string;
  colors: BadgeColors;
}

/** Small pill used for source status and extraction quality. */
export function StatusBadge({ label, colors }: StatusBadgeProps) {
  return (
    <View style={[styles.badge, { backgroundColor: colors.bg }]}>
      <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xxs,
    borderRadius: tokens.radii.full,
  },
  label: {
    ...tokens.typography.caption,
    fontWeight: "600",
  },
});
