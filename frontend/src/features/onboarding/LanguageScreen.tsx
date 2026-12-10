import { localizeError } from "@/api/errors";
import { Banner } from "@/components/ui/Banner";
import { PrimaryButton } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./LanguageScreen.styles";
import { type UiLanguage, markOnboardingComplete, saveLanguage } from "./storage";

const LANGUAGES: { value: UiLanguage; nativeName: string; labelKey: string }[] = [
  { value: "th", nativeName: "ไทย", labelKey: "onboarding.languageThai" },
  { value: "en", nativeName: "English", labelKey: "onboarding.languageEnglish" },
];

export default function LanguageScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { t, i18n } = useTranslation();
  const router = useRouter();
  // Thai is the default (contract 9.1) unless English was already chosen.
  const [selected, setSelected] = useState<UiLanguage>(i18n.language === "en" ? "en" : "th");
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  const choose = useCallback(
    (language: UiLanguage) => {
      setSelected(language);
      setError(null);
      // Preview the choice right away so the rest of the screen reads in it.
      void i18n.changeLanguage(language);
    },
    [i18n],
  );

  const handleContinue = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    try {
      await saveLanguage(selected);
      await markOnboardingComplete();
      router.replace("/auth/sign-in");
    } catch (cause) {
      setError(cause);
    } finally {
      setSubmitting(false);
    }
  }, [selected, router]);

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.body}>
        <View style={styles.iconCircle}>
          <Icon name="translate" size="xl" color="primary" />
        </View>
        <Text variant="headline" style={styles.title} accessibilityRole="header">
          {t("onboarding.selectLanguage")}
        </Text>
        <Text variant="body" tone="muted" style={styles.subtitle}>
          {t("onboarding.languageHint")}
        </Text>

        <View accessibilityRole="radiogroup" style={styles.options}>
          {LANGUAGES.map((language) => {
            const isSelected = selected === language.value;
            return (
              <Pressable
                key={language.value}
                style={[styles.option, isSelected ? styles.optionSelected : null]}
                onPress={() => choose(language.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isSelected }}
                accessibilityLabel={t(language.labelKey)}
                testID={`language-${language.value}`}
              >
                <View style={styles.optionText}>
                  <Text variant="subtitle">{language.nativeName}</Text>
                  <Text variant="bodySmall" tone="muted">
                    {t(language.labelKey)}
                  </Text>
                </View>
                <Icon
                  name={isSelected ? "check-circle" : "circle-outline"}
                  size="lg"
                  color={isSelected ? "primary" : "outline"}
                />
              </Pressable>
            );
          })}
        </View>

        {error ? <Banner variant="error" message={localizeError(error)} /> : null}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label={t("common.next")}
          onPress={handleContinue}
          loading={submitting}
          fullWidth
          testID="language-continue"
        />
      </View>
    </SafeAreaView>
  );
}
