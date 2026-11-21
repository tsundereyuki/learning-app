import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { createStyles } from "./WelcomeScreen.styles";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** Contract 9.1: the intro has at most three slides. */
const INTRO_SLIDES = [
  { title: "onboarding.step1Title", description: "onboarding.step1Desc" },
  { title: "onboarding.step2Title", description: "onboarding.step2Desc" },
  { title: "onboarding.step3Title", description: "onboarding.step3Desc" },
] as const;

export default function WelcomeScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const isLastSlide = slide === INTRO_SLIDES.length - 1;

  const goToLanguage = useCallback(() => {
    router.replace("/(onboarding)/language");
  }, [router]);

  const handleNext = useCallback(() => {
    if (isLastSlide) {
      goToLanguage();
      return;
    }
    setSlide((current) => current + 1);
  }, [goToLanguage, isLastSlide]);

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      <View style={{ alignItems: "center", marginBottom: 16 }}>
        <Text style={[styles.title, { color: theme.colors.onSurface }]}>
          {i18n.t("onboarding.welcomeTitle")}
        </Text>
        <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
          {i18n.t("onboarding.welcomeSubtitle")}
        </Text>
      </View>

      <View style={styles.step}>
        <View style={styles.stepNumber}>
          <Text style={[{ color: theme.colors.onSurface }, styles.stepNumberText]}>
            {slide + 1}
          </Text>
        </View>
        <View style={styles.stepText}>
          <Text style={[styles.stepTitle, { color: theme.colors.onSurface }]}>
            {i18n.t(INTRO_SLIDES[slide].title)}
          </Text>
          <Text style={[styles.stepDescription, { color: theme.colors.onSurfaceVariant }]}>
            {i18n.t(INTRO_SLIDES[slide].description)}
          </Text>
        </View>
      </View>

      <View style={styles.dots}>
        {INTRO_SLIDES.map((introSlide) => (
          <View
            key={introSlide.title}
            style={[
              styles.dot,
              INTRO_SLIDES[slide].title === introSlide.title ? styles.dotActive : null,
            ]}
            testID={`intro-dot-${introSlide.title}`}
          />
        ))}
      </View>

      <View style={styles.buttonGroup}>
        <PrimaryButton
          label={isLastSlide ? i18n.t("common.start") : i18n.t("common.next")}
          style={styles.button}
          onPress={handleNext}
          accessibilityLabel={isLastSlide ? i18n.t("common.start") : i18n.t("common.next")}
          testID="intro-next"
        />
        <SecondaryButton
          label={i18n.t("onboarding.skip")}
          style={styles.button}
          onPress={goToLanguage}
          accessibilityLabel={i18n.t("onboarding.skip")}
          testID="intro-skip"
        />
      </View>
    </SafeAreaView>
  );
}
