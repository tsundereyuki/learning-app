import { getClerkAvailability } from "@/api/endpoints/auth";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useClerk } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { ScrollView, Text, View } from "react-native";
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
        const result = await startHostedAuth({
          mode: mode === "register" ? "sign-up" : "sign-in",
          redirectUrl: "thaistudy://auth/callback",
        });
        if (!result.createdSessionId) return;
      }
      const token = await clerk.session?.getToken({ skipCache: true });
      if (!token) throw new Error(i18n.t("errors.SOCIAL_LOGIN_FAILED"));
      await signInClerk(token);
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
        <SecondaryButton
          label={i18n.t("auth.legacyAccount")}
          disabled={busy}
          onPress={() => router.push("/auth/legacy-sign-in")}
          style={styles.switchButton}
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
