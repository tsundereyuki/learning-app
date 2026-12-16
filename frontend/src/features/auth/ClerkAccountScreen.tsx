import { getClerkAvailability } from "@/api/endpoints/auth";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useClerk } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { useQueryClient } from "@tanstack/react-query";
import { makeRedirectUri } from "expo-auth-session";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./styles";

export function ClerkAccountScreen({ mode }: { mode: "sign-in" | "register" }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const clerk = useClerk();
  const { startHostedAuth } = useHostedAuth();
  const { signInClerk } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const submitting = useRef(false);

  const authenticate = async () => {
    if (submitting.current || !clerk.loaded) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    try {
      // Check the deployed backend before changing any browser session.
      if (!(await getClerkAvailability()).enabled)
        throw new Error(i18n.t("auth.clerkBackendUnavailable"));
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
          mode: mode === "register" ? "sign-up" : "sign-in",
          redirectUrl,
        });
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

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={[styles.brand, { color: theme.colors.primary }]}>NoteSpark</Text>
          <Text style={[styles.title, { color: theme.colors.onSurface }]}>
            {i18n.t(mode === "register" ? "auth.registerTitle" : "auth.signInTitle")}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            {i18n.t("auth.clerkMethods")}
          </Text>
        </View>
        {error ? <ErrorState error={error} /> : null}
        <PrimaryButton
          label={i18n.t(mode === "register" ? "auth.registerButton" : "auth.signInButton")}
          loading={busy}
          disabled={!clerk.loaded}
          onPress={authenticate}
          style={styles.submitButton}
        />
        {clerk.session ? (
          <SecondaryButton
            label={i18n.t("auth.useAnotherAccount")}
            disabled={busy}
            onPress={switchClerkAccount}
            style={styles.switchButton}
          />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
