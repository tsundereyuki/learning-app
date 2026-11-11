import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { createStyles } from "@/features/screens/onboarding-language.styles";
import i18n from "@/i18n";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LanguageScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const router = useRouter();
  const { startGuestSession } = useAuth();
  const [selectedLang, setSelectedLang] = useState<"th" | "en">("th");
  const [error, setError] = useState<unknown>(null);
  const [submitting, setSubmitting] = useState(false);

  /**
   * Contract 8: the guest session has to exist before the consent can be
   * recorded (`PUT /v1/me/consent` is an authenticated endpoint).
   */
  const handleContinue = useCallback(async () => {
    setSubmitting(true);
    setError(null);
    try {
      await i18n.changeLanguage(selectedLang);
      await startGuestSession();
      router.replace("/(onboarding)/consent");
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }, [selectedLang, startGuestSession, router]);

  const isSelected = (lang: "th" | "en") => selectedLang === lang;

  if (error) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        <ErrorState error={error} onRetry={handleContinue} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      <Text style={[styles.title, { color: theme.colors.onSurface }]}>
        {i18n.t("onboarding.selectLanguage")}
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
        {i18n.t("onboarding.welcomeSubtitle")}
      </Text>

      <View style={{ flexDirection: "row", gap: 16, marginBottom: 16 }}>
        <TouchableOpacity
          style={[
            styles.langCard,
            isSelected("th") ? styles.langCardSelected : styles.langCardUnselected,
          ]}
          onPress={() => setSelectedLang("th")}
          accessibilityRole="radio"
          accessibilityState={{ checked: isSelected("th") }}
          accessibilityLabel={i18n.t("onboarding.languageThai")}
          testID="language-th"
        >
          <Text style={[{ color: theme.colors.onSurface }, styles.langLabel]}>ไทย</Text>
          <Text style={[styles.langSubLabel, { color: theme.colors.onSurfaceVariant }]}>Thai</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            styles.langCard,
            isSelected("en") ? styles.langCardSelected : styles.langCardUnselected,
          ]}
          onPress={() => setSelectedLang("en")}
          accessibilityRole="radio"
          accessibilityState={{ checked: isSelected("en") }}
          accessibilityLabel={i18n.t("onboarding.languageEnglish")}
          testID="language-en"
        >
          <Text style={[{ color: theme.colors.onSurface }, styles.langLabel]}>English</Text>
          <Text style={[styles.langSubLabel, { color: theme.colors.onSurfaceVariant }]}>
            English
          </Text>
        </TouchableOpacity>
      </View>

      <PrimaryButton
        label={i18n.t("common.next")}
        onPress={handleContinue}
        loading={submitting}
        style={{ marginTop: 24 }}
        accessibilityLabel={i18n.t("common.next")}
        testID="language-continue"
      />
    </SafeAreaView>
  );
}
