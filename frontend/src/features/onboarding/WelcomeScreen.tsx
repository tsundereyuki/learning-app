import { GhostButton, PrimaryButton } from "@/components/ui/Buttons";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { BrandMark } from "@/features/auth/BrandMark";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./WelcomeScreen.styles";

/** Contract 9.1: the intro has at most three slides. */
const INTRO_SLIDES: readonly { title: string; description: string; icon: IconName }[] = [
  { title: "onboarding.step1Title", description: "onboarding.step1Desc", icon: "camera-outline" },
  {
    title: "onboarding.step2Title",
    description: "onboarding.step2Desc",
    icon: "text-box-search-outline",
  },
  { title: "onboarding.step3Title", description: "onboarding.step3Desc", icon: "cards-outline" },
];

export default function WelcomeScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { t } = useTranslation();
  const router = useRouter();
  const [slide, setSlide] = useState(0);
  const isLastSlide = slide === INTRO_SLIDES.length - 1;
  const current = INTRO_SLIDES[slide];

  const goToLanguage = useCallback(() => {
    router.replace("/(onboarding)/language");
  }, [router]);

  const handleNext = useCallback(() => {
    if (isLastSlide) {
      goToLanguage();
      return;
    }
    setSlide((index) => index + 1);
  }, [goToLanguage, isLastSlide]);

  const nextLabel = isLastSlide ? t("onboarding.getStarted") : t("common.next");

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <BrandMark size={32} showName={false} />
        {isLastSlide ? null : (
          <GhostButton
            label={t("onboarding.skip")}
            onPress={goToLanguage}
            size="sm"
            testID="intro-skip"
          />
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.illustration}>
          <Icon name={current.icon} size={56} color="primary" />
        </View>
        <Text variant="overline" tone="primary" style={styles.counter}>
          {t("onboarding.stepCounter", { current: slide + 1, total: INTRO_SLIDES.length })}
        </Text>
        <Text variant="headline" style={styles.title} accessibilityRole="header">
          {t(current.title)}
        </Text>
        <Text variant="body" tone="muted" style={styles.description}>
          {t(current.description)}
        </Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityElementsHidden importantForAccessibility="no">
          {INTRO_SLIDES.map((introSlide, index) => (
            <View
              key={introSlide.title}
              style={[styles.dot, index === slide ? styles.dotActive : null]}
              testID={`intro-dot-${introSlide.title}`}
            />
          ))}
        </View>
        <PrimaryButton
          label={nextLabel}
          trailingIcon={isLastSlide ? undefined : "arrow-right"}
          onPress={handleNext}
          fullWidth
          testID="intro-next"
        />
      </View>
    </SafeAreaView>
  );
}
