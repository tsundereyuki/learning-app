import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import type { IconName } from "../materialDisplay";

/** Titled block of the generate form. */
export function OptionGroup({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.groupTitle}>
        {title}
      </Text>
      {hint ? <Text style={styles.groupHint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/**
 * Wrapping row of selectable chips. Single select by default; with
 * `multiple` the `selected` list is toggled per chip.
 */
export function ChipGroup<T extends string>({
  options,
  selected,
  onToggle,
  multiple = false,
  testIDPrefix,
}: {
  options: ChipOption<T>[];
  selected: T | T[];
  onToggle: (value: T) => void;
  multiple?: boolean;
  testIDPrefix?: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const isSelected = (value: T) =>
    Array.isArray(selected) ? selected.includes(value) : selected === value;

  return (
    <View style={styles.chipRow} accessibilityRole={multiple ? undefined : "radiogroup"}>
      {options.map((option) => {
        const active = isSelected(option.value);
        return (
          <TouchableOpacity
            key={option.value}
            accessibilityRole={multiple ? "checkbox" : "radio"}
            accessibilityState={multiple ? { checked: active } : { selected: active }}
            accessibilityLabel={option.label}
            onPress={() => {
              haptics.light();
              onToggle(option.value);
            }}
            style={[styles.chip, active && styles.chipActive]}
            testID={testIDPrefix ? `${testIDPrefix}-${option.value}` : undefined}
          >
            {multiple && active ? (
              <MaterialCommunityIcons
                name="check"
                size={16}
                color={theme.colors.onSecondaryContainer}
              />
            ) : null}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon: IconName;
}

/** Full-width segmented control (used for the material type). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  disabled = false,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active, disabled }}
            disabled={disabled}
            onPress={() => {
              if (active) return;
              haptics.light();
              onChange(option.value);
            }}
            style={[styles.segment, active && styles.segmentActive]}
            testID={`generate-type-${option.value}`}
          >
            <MaterialCommunityIcons
              name={option.icon}
              size={18}
              color={active ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
            />
            <Text
              style={[styles.segmentText, active && styles.segmentTextActive]}
              numberOfLines={1}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

/** Minus / value / plus control for a bounded count. */
export function CountStepper({
  value,
  min,
  max,
  step,
  unitLabel,
  onChange,
  testID,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  unitLabel: (count: number) => string;
  onChange: (value: number) => void;
  testID?: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const canDecrease = value > min;
  const canIncrease = value < max;

  const stepButton = (direction: -1 | 1) => {
    const enabled = direction < 0 ? canDecrease : canIncrease;
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={
          direction < 0 ? i18n.t("generate.decrease") : i18n.t("generate.increase")
        }
        accessibilityState={{ disabled: !enabled }}
        disabled={!enabled}
        onPress={() => {
          haptics.light();
          onChange(Math.min(max, Math.max(min, value + direction * step)));
        }}
        style={[styles.stepButton, !enabled && styles.stepButtonDisabled]}
        testID={testID ? `${testID}-${direction < 0 ? "minus" : "plus"}` : undefined}
      >
        <MaterialCommunityIcons
          name={direction < 0 ? "minus" : "plus"}
          size={20}
          color={enabled ? theme.colors.primary : theme.colors.outline}
        />
      </TouchableOpacity>
    );
  };

  return (
    <View
      style={styles.stepper}
      accessibilityRole="adjustable"
      accessibilityValue={{ min, max, now: value }}
    >
      {stepButton(-1)}
      <View style={styles.stepValue}>
        <Text style={styles.stepNumber} testID={testID ? `${testID}-value` : undefined}>
          {value}
        </Text>
        <Text style={styles.stepUnit}>{unitLabel(value)}</Text>
      </View>
      {stepButton(1)}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    group: {
      marginTop: 24,
    },
    groupTitle: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.colors.onSurface,
      marginBottom: 10,
    },
    groupHint: {
      fontSize: 13,
      lineHeight: 19,
      color: theme.colors.onSurfaceVariant,
      marginTop: -4,
      marginBottom: 10,
    },
    chipRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    chip: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      minHeight: 36,
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: tokens.radii.full,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    chipActive: {
      borderColor: theme.colors.secondaryContainer,
      backgroundColor: theme.colors.secondaryContainer,
    },
    chipText: {
      fontSize: 14,
      fontWeight: "500",
      color: theme.colors.onSurface,
    },
    chipTextActive: {
      color: theme.colors.onSecondaryContainer,
      fontWeight: "600",
    },
    segmented: {
      flexDirection: "row",
      padding: 4,
      borderRadius: tokens.radii.lg,
      backgroundColor: theme.colors.surfaceVariant,
      gap: 4,
    },
    segment: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      minHeight: 40,
      paddingHorizontal: 6,
      borderRadius: tokens.radii.md,
    },
    segmentActive: {
      backgroundColor: theme.colors.primary,
    },
    segmentText: {
      fontSize: 13,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
      flexShrink: 1,
    },
    segmentTextActive: {
      color: theme.colors.onPrimary,
    },
    stepper: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      padding: 8,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    stepButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    stepButtonDisabled: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    stepValue: {
      alignItems: "center",
    },
    stepNumber: {
      fontSize: 24,
      fontWeight: "700",
      color: theme.colors.onSurface,
    },
    stepUnit: {
      fontSize: 12,
      color: theme.colors.onSurfaceVariant,
    },
  });
