import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

export interface Option<V extends string> {
  value: V;
  label: string;
}

interface OptionGroupProps<V extends string> {
  label: string;
  options: Option<V>[];
  value: V | undefined;
  onChange: (value: V) => void;
  testID?: string;
}

/** A labelled single-choice group rendered as wrapping chips. */
export function OptionGroup<V extends string>({
  label,
  options,
  value,
  onChange,
  testID,
}: OptionGroupProps<V>) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.group} testID={testID}>
      <Text variant="label">{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => {
                if (!selected) onChange(option.value);
              }}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected, checked: selected }}
              style={({ pressed }) => [
                styles.chip,
                selected && styles.chipSelected,
                pressed && styles.pressed,
              ]}
            >
              {selected ? (
                <MaterialCommunityIcons
                  name="check"
                  size={tokens.iconSize.sm}
                  color={theme.colors.onPrimaryContainer}
                />
              ) : null}
              <Text
                variant="label"
                style={{
                  color: selected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant,
                }}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    group: {
      gap: tokens.spacing.sm,
      paddingHorizontal: tokens.spacing.lg,
      paddingVertical: tokens.spacing.md,
    },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: tokens.spacing.sm },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.xs,
      minHeight: 36,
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
    pressed: { opacity: 0.7 },
  });
