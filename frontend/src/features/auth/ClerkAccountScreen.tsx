import { getClerkAvailability } from "@/api/endpoints/auth";
import { localizeError } from "@/api/errors";
import { SIGN_IN_BYPASS_AVAILABLE, useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { GhostButton, PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { LanguageToggle } from "@/features/onboarding/LanguageToggle";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useClerk } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { useQueryClient } from "@tanstack/react-query";
import { makeRedirectUri } from "expo-auth-session";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BrandMark } from "./BrandMark";
import { createStyles } from "./styles";

export type AccountMode = "sign-in" | "register";

/**
 * Sign-in and registration. Both go through Clerk's hosted pages in the system
 * browser; the app then exchanges the Clerk session for the local account.
 */
export function ClerkAccountScreen({ mode }: { mode: AccountMode }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { t } = useTranslation();
  const clerk = useClerk();
  const { startHostedAuth } = useHostedAuth();
  const { signInClerk, bypassSignIn } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const submitting = useRef(false);
  const isRegister = mode === "register";

  const authenticate = async () => {
    if (submitting.current || !clerk.loaded) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      // Check the deployed backend before changing any browser session.
      if (!(await getClerkAvailability()).enabled)
        throw new Error(t("auth.clerkBackendUnavailable"));
      if (!clerk.session) {
        // Installed builds use the callback registered by the Clerk Expo plugin.
        // Expo Go returns through Metro's address: exp://<LAN IP>:8081 over Wi-Fi,
        // exp://127.0.0.1:8081 over USB (adb reverse). Clerk must allowlist each one.
        const redirectUrl =
          Constants.executionEnvironment === "storeClient"
            ? makeRedirectUri({ path: "auth/callback" })
            : undefined;
        if (__DEV__ && redirectUrl) console.info(`Clerk Expo Go redirect URL: ${redirectUrl}`);
        const result = await startHostedAuth({
          mode: isRegister ? "sign-up" : "sign-in",
          redirectUrl,
        });
        // The student closed the browser: stay here without an error.
        if (!result.createdSessionId) return;
      }
      await signInClerk();
      await queryClient.cancelQueries();
      queryClient.clear();
      router.replace("/");
    } catch (cause) {
      setError(cause);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const switchClerkAccount = async () => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      await clerk.signOut();
    } catch (cause) {
      setError(cause);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const switchMode = () => {
    if (busy) return;
    router.replace(isRegister ? "/auth/sign-in" : "/auth/register");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <View style={styles.topBar}>
        <LanguageToggle />
      </View>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <BrandMark size={64} showName={false} />
            <Text variant="headline" style={styles.title} accessibilityRole="header">
              {t(isRegister ? "auth.registerTitle" : "auth.signInTitle")}
            </Text>
            <Text variant="body" tone="muted" style={styles.subtitle}>
              {t(isRegister ? "auth.registerSubtitle" : "auth.signInSubtitle")}
            </Text>
          </View>

          {error ? (
            <Banner variant="error" message={localizeError(error)} style={styles.error} />
          ) : null}

          <PrimaryButton
            label={t(isRegister ? "auth.registerButton" : "auth.signInButton")}
            icon="login-variant"
            loading={busy}
            disabled={!clerk.loaded}
            onPress={authenticate}
            accessibilityHint={t("auth.clerkMethods")}
            testID="auth-submit"
          />
          <Text variant="caption" tone="muted" style={styles.methods}>
            {t("auth.clerkMethods")}
          </Text>

          {SIGN_IN_BYPASS_AVAILABLE ? (
            <GhostButton
              label={t("auth.devBypass")}
              icon="debug-step-over"
              disabled={busy}
              onPress={() => {
                bypassSignIn();
                router.replace("/");
              }}
              style={styles.switchButton}
              testID="auth-dev-bypass"
            />
          ) : null}

          {clerk.session ? (
            <SecondaryButton
              label={t("auth.useAnotherAccount")}
              disabled={busy}
              onPress={switchClerkAccount}
              style={styles.switchButton}
              testID="auth-switch-account"
            />
          ) : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.modeRow}>
          <Text variant="bodySmall" tone="muted">
            {t(isRegister ? "auth.haveAccount" : "auth.noAccount")}
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={switchMode}
            hitSlop={8}
            testID="auth-switch-mode"
          >
            <Text variant="label" tone="primary">
              {t(isRegister ? "auth.toSignIn" : "auth.toRegister")}
            </Text>
          </Pressable>
        </View>
        <View style={styles.secureRow}>
          <Icon name="shield-lock-outline" size="sm" />
          <Text variant="caption" tone="muted">
            {t("auth.securedBy")}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
