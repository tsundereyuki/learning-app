import { localizeError } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandMark } from "./BrandMark";

/** Shown while fonts load and the saved account is restored on cold start. */
export function LaunchSplash() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  return (
    <View
      style={[styles.center, { backgroundColor: theme.colors.background }]}
      accessibilityLiveRegion="polite"
      accessibilityLabel={t("common.loading")}
    >
      <BrandMark size={72} />
      <ActivityIndicator style={styles.spinner} color={theme.colors.primary} />
    </View>
  );
}

/**
 * The student has a valid sign-in but the account could not be loaded (offline,
 * server down). Offer a retry rather than bouncing them to the sign-in screen.
 */
export function RestoreErrorScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { restoreError, retryRestore, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: theme.colors.background }]}>
      <View style={styles.errorBody} accessibilityRole="alert">
        <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceVariant }]}>
          <Icon name="cloud-off-outline" size="xl" />
        </View>
        <Text variant="title" style={styles.centerText} accessibilityRole="header">
          {t("auth.restoreFailedTitle")}
        </Text>
        <Text variant="body" tone="muted" style={styles.centerText}>
          {localizeError(restoreError)}
        </Text>
      </View>
      <View style={styles.actions}>
        <PrimaryButton label={t("common.retry")} onPress={retryRestore} testID="restore-retry" />
        <SecondaryButton
          label={t("auth.signOut")}
          onPress={handleSignOut}
          loading={signingOut}
          testID="restore-sign-out"
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
    paddingHorizontal: tokens.layout.screenPadding,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  spinner: {
    marginTop: tokens.spacing["3xl"],
  },
  errorBody: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.md,
    width: "100%",
    maxWidth: tokens.layout.maxContentWidth,
    alignSelf: "center",
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: tokens.spacing.sm,
  },
  centerText: {
    textAlign: "center",
  },
  actions: {
    gap: tokens.spacing.md,
    paddingBottom: tokens.spacing["2xl"],
    width: "100%",
    maxWidth: tokens.layout.maxContentWidth,
    alignSelf: "center",
  },
});
