import { getMeta } from "@/api/endpoints/meta";
import { localizeError } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { GhostButton, PrimaryButton } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./ConsentModal.styles";

/**
 * Blocks the app until the signed-in account has agreed to AI processing.
 * Rendered once at the root; it appears over whatever screen is current and
 * disappears as soon as the backend has recorded the acceptance.
 */
export function ConsentModal() {
  const { user, isLoading, hasConsent } = useAuth();
  if (!user || isLoading || hasConsent) return null;
  // Keyed by account so a different account never inherits a ticked checkbox.
  return <ConsentContent key={user.id} />;
}

type VersionState =
  | { status: "loading" }
  | { status: "ready"; version: string }
  | { status: "error"; error: unknown };

function useConsentVersion() {
  const [state, setState] = useState<VersionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt re-runs the request on retry.
  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    getMeta()
      .then((meta) => {
        if (!cancelled) setState({ status: "ready", version: meta.consentVersion });
      })
      .catch((error: unknown) => {
        // Never record consent against a guessed policy version.
        if (!cancelled) setState({ status: "error", error });
      });
    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return { state, retry };
}

function ConsentContent() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { t } = useTranslation();
  const { acceptConsent, signOut } = useAuth();
  const { state: versionState, retry: retryVersion } = useConsentVersion();
  const [accepted, setAccepted] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const version = versionState.status === "ready" ? versionState.version : null;
  const busy = saving || signingOut;

  const handleAccept = useCallback(async () => {
    if (!accepted || !version || busy) return;
    setSaving(true);
    setError(null);
    try {
      await acceptConsent(version);
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }, [accepted, acceptConsent, version, busy]);

  const handleDecline = useCallback(async () => {
    if (busy) return;
    setSigningOut(true);
    setError(null);
    try {
      await signOut();
    } catch (cause) {
      setError(cause);
    } finally {
      setSigningOut(false);
    }
  }, [busy, signOut]);

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      // Consent is required; the hardware back button must not dismiss it.
      onRequestClose={() => undefined}
      testID="consent-modal"
    >
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.content} accessibilityViewIsModal>
            <View style={styles.iconCircle}>
              <Icon name="shield-check-outline" size="xl" color="primary" />
            </View>
            <Text variant="headline" style={styles.title} accessibilityRole="header">
              {t("onboarding.consentTitle")}
            </Text>
            <Text variant="body" tone="muted" style={styles.description}>
              {t("onboarding.consentDesc")}
            </Text>

            <Pressable
              style={styles.privacyLink}
              onPress={() => setShowPrivacy(true)}
              accessibilityRole="link"
              hitSlop={8}
            >
              <Icon name="file-document-outline" size="sm" color="primary" />
              <Text variant="label" tone="primary">
                {t("onboarding.consentPrivacy")}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.checkboxRow, accepted ? styles.checkboxRowChecked : null]}
              onPress={() => setAccepted((value) => !value)}
              disabled={busy}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: accepted, disabled: busy }}
              accessibilityLabel={t("onboarding.consentCheckbox")}
              testID="consent-checkbox"
            >
              <Icon
                name={accepted ? "checkbox-marked" : "checkbox-blank-outline"}
                size="lg"
                color={accepted ? "primary" : "outline"}
              />
              <Text variant="body" style={styles.checkboxLabel}>
                {t("onboarding.consentCheckbox")}
              </Text>
            </Pressable>

            {versionState.status === "error" ? (
              <View style={styles.versionError}>
                <Banner variant="warning" message={t("onboarding.consentVersionError")} />
                <GhostButton label={t("common.retry")} onPress={retryVersion} size="sm" />
              </View>
            ) : null}
            {error ? <Banner variant="error" message={localizeError(error)} /> : null}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <PrimaryButton
            label={t("onboarding.acceptAndStart")}
            onPress={handleAccept}
            disabled={!accepted || !version || signingOut}
            loading={saving}
            fullWidth
            testID="consent-accept"
          />
          <GhostButton
            label={t("onboarding.consentDecline")}
            onPress={handleDecline}
            loading={signingOut}
            disabled={saving}
            fullWidth
            testID="consent-decline"
          />
        </View>

        <PrivacySheet visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
      </SafeAreaView>
    </Modal>
  );
}

function PrivacySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { t } = useTranslation();

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <Text variant="title" accessibilityRole="header" style={styles.sheetTitle}>
            {t("onboarding.privacyModalTitle")}
          </Text>
          <ScrollView style={styles.sheetBody}>
            <Text variant="body" tone="muted">
              {t("onboarding.privacyModalContent")}
            </Text>
          </ScrollView>
          <PrimaryButton label={t("common.close")} onPress={onClose} fullWidth />
        </View>
      </View>
    </Modal>
  );
}
