import { useAuth } from "@/auth/AuthProvider";
import { GhostButton, PrimaryButton } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

/** How long to wait for the browser flow before offering a clear way out. */
export const CALLBACK_STALL_MS = 10_000;

/**
 * Landing route for the OAuth redirect. The sign-in screen that opened the
 * browser redeems the code with its in-memory PKCE verifier; this screen only
 * waits for that to finish. Opening an old link or cold-starting here must
 * never establish a session on its own.
 */
export default function AuthCallbackScreen() {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { isAuthenticated, isLoading } = useAuth();
  const [stalled, setStalled] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isLoading) router.replace("/");
  }, [isAuthenticated, isLoading]);

  useEffect(() => {
    const timer = setTimeout(() => setStalled(true), CALLBACK_STALL_MS);
    return () => clearTimeout(timer);
  }, []);

  const goToSignIn = () => router.replace("/auth/sign-in");
  const showStalled = stalled && !isLoading && !isAuthenticated;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.body} accessibilityLiveRegion="polite">
        {showStalled ? (
          <>
            <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceVariant }]}>
              <Icon name="link-variant-off" size="xl" />
            </View>
            <Text variant="title" style={styles.center} accessibilityRole="header">
              {t("auth.callbackStalledTitle")}
            </Text>
            <Text variant="body" tone="muted" style={styles.center}>
              {t("auth.callbackStalledBody")}
            </Text>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Text variant="body" tone="muted" style={styles.center}>
              {t("auth.returningToApp")}
            </Text>
          </>
        )}
      </View>
      <View style={styles.actions}>
        {showStalled ? (
          <PrimaryButton label={t("auth.signInButton")} onPress={goToSignIn} />
        ) : (
          <GhostButton label={t("auth.signInButton")} onPress={goToSignIn} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: tokens.layout.screenPadding,
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.lg,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    textAlign: "center",
    maxWidth: 360,
  },
  actions: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    paddingBottom: tokens.spacing["2xl"],
  },
});
