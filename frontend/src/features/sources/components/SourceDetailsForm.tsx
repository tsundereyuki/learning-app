import { Text, TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

export type LanguageHint = "th" | "en" | null;

/** Matches the backend limit for source titles. */
export const MAX_SOURCE_TITLE_LENGTH = 120;

interface SourceDetailsFormProps {
  title: string;
  onTitleChange: (title: string) => void;
  language: LanguageHint;
  onLanguageChange: (language: LanguageHint) => void;
  disabled?: boolean;
}

const LANGUAGE_OPTIONS: { value: LanguageHint; labelKey: string }[] = [
  { value: null, labelKey: "upload.languageAuto" },
  { value: "th", labelKey: "onboarding.languageThai" },
  { value: "en", labelKey: "onboarding.languageEnglish" },
];

/** Optional title and document-language hint, shared by import and capture review. */
export function SourceDetailsForm({
  title,
  onTitleChange,
  language,
  onLanguageChange,
  disabled,
}: SourceDetailsFormProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.field}>
        <Text style={styles.label}>{i18n.t("upload.titleLabel")}</Text>
        <TextInput
          style={[styles.input, focused && styles.inputFocused]}
          value={title}
          onChangeText={onTitleChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={i18n.t("review.sourceTitlePlaceholder")}
          placeholderTextColor={theme.colors.onSurfaceVariant}
          maxLength={MAX_SOURCE_TITLE_LENGTH}
          editable={!disabled}
          autoCapitalize="sentences"
          returnKeyType="done"
          accessibilityLabel={i18n.t("upload.titleLabel")}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>{i18n.t("review.langHint")}</Text>
        <View style={styles.segmented} accessibilityRole="radiogroup">
          {LANGUAGE_OPTIONS.map((option) => {
            const selected = option.value === language;
            return (
              <Pressable
                key={option.labelKey}
                accessibilityRole="radio"
                accessibilityState={{ selected, disabled: Boolean(disabled) }}
                disabled={disabled}
                onPress={() => onLanguageChange(option.value)}
                style={[styles.segment, selected && styles.segmentSelected]}
              >
                <Text style={[styles.segmentLabel, selected && styles.segmentLabelSelected]}>
                  {i18n.t(option.labelKey)}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.help}>{i18n.t("upload.languageHelp")}</Text>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      gap: tokens.spacing.xl,
    },
    field: {
      gap: tokens.spacing.sm,
    },
    label: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
    },
    input: {
      ...tokens.typography.body,
      minHeight: tokens.layout.controlHeight,
      paddingHorizontal: tokens.spacing.lg,
      paddingVertical: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      color: theme.colors.onSurface,
    },
    inputFocused: {
      borderColor: theme.colors.primary,
    },
    segmented: {
      flexDirection: "row",
      padding: tokens.spacing.xs,
      gap: tokens.spacing.xs,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.surfaceVariant,
    },
    segment: {
      flex: 1,
      minHeight: 40,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: tokens.radii.sm,
      paddingHorizontal: tokens.spacing.sm,
    },
    segmentSelected: {
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 1,
      shadowRadius: 2,
      elevation: 1,
    },
    segmentLabel: {
      ...tokens.typography.label,
      color: theme.colors.onSurfaceVariant,
    },
    segmentLabelSelected: {
      color: theme.colors.onSurface,
    },
    help: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
  });
