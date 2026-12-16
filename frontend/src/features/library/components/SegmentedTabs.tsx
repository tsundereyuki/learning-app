import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { Pressable, StyleSheet, View } from "react-native";

export interface SegmentOption<K extends string> {
  key: K;
  label: string;
}

interface SegmentedTabsProps<K extends string> {
  options: SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
}

export function SegmentedTabs<K extends string>({
  options,
  value,
  onChange,
}: SegmentedTabsProps<K>) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View accessibilityRole="tablist" style={styles.container}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text variant="label" tone={active ? "default" : "muted"} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      padding: tokens.spacing.xs,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    segment: {
      flex: 1,
      minHeight: 36,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: tokens.spacing.sm,
      borderRadius: tokens.radii.sm,
    },
    segmentActive: {
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.shadow,
      ...tokens.elevation.sm,
    },
  });
