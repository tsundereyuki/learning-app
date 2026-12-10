import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";
import type { IconName } from "../itemIcons";

interface FilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
}

export function FilterChip({ label, selected, onPress, icon }: FilterChipProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const color = selected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={tokens.iconSize.sm} color={color} /> : null}
      <Text variant="label" style={{ color }}>
        {label}
      </Text>
    </Pressable>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.xs,
      minHeight: 34,
      paddingHorizontal: tokens.spacing.md,
      borderRadius: tokens.radii.full,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    chipSelected: {
      borderColor: theme.colors.primaryContainer,
      backgroundColor: theme.colors.primaryContainer,
    },
  });
