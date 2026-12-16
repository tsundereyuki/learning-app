import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, View } from "react-native";
import { type UiLanguage, saveLanguage } from "./storage";

const OPTIONS: { value: UiLanguage; label: string }[] = [
  { value: "th", label: "ไทย" },
  { value: "en", label: "EN" },
];

/** Compact segmented control for switching the UI language before sign-in. */
export function LanguageToggle() {
  const theme = useAppTheme();
  const { t, i18n } = useTranslation();
  const current: UiLanguage = i18n.language === "en" ? "en" : "th";

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t("auth.language")}
      style={[styles.group, { borderColor: theme.colors.outlineVariant }]}
    >
      {OPTIONS.map((option) => {
        const selected = option.value === current;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={
              option.value === "th" ? t("onboarding.languageThai") : t("onboarding.languageEnglish")
            }
            testID={`language-toggle-${option.value}`}
            hitSlop={tokens.spacing.xs}
            onPress={() => {
              if (!selected) void saveLanguage(option.value).catch(() => undefined);
            }}
            style={[
              styles.option,
              selected && { backgroundColor: theme.colors.secondaryContainer },
            ]}
          >
            <Text
              variant="label"
              style={{
                color: selected ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    flexDirection: "row",
    borderWidth: 1,
    borderRadius: tokens.radii.full,
    padding: tokens.spacing.xxs,
  },
  option: {
    minWidth: 48,
    minHeight: 32,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
});
