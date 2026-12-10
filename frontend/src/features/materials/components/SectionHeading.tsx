import { Text } from "@/components/ui/Typography";
import { useAppTheme } from "@/theme/useAppTheme";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

interface SectionHeadingProps {
  title: string;
  /** Optional count or trailing control. */
  trailing?: ReactNode;
}

export function SectionHeading({ title, trailing }: SectionHeadingProps) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.row}>
      <Text accessibilityRole="header" style={[styles.title, { color: colors.onSurface }]}>
        {title}
      </Text>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 28,
    marginBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: "700",
    flexShrink: 1,
  },
});
