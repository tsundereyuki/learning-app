import { getMeta } from "@/api/endpoints/meta";
import { useAuth } from "@/auth/AuthProvider";
import { PrimaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { createStyles } from "./ConsentModal.styles";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { useCallback, useEffect, useState } from "react";
import { Modal, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function ConsentModal() {
  const { user, isLoading, hasConsent } = useAuth();
  if (!user || isLoading || hasConsent) return null;
  return <ConsentContent key={user.id} />;
}

function ConsentContent() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { acceptConsent } = useAuth();
  const [accepted, setAccepted] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);
  // Store the backend policy version alongside the account’s acceptance.
  const [consentVersion, setConsentVersion] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getMeta()
      .then((meta) => {
        if (!cancelled) setConsentVersion(meta.consentVersion);
      })
      .catch(() => {
        // Fall back to a local version so the student can still continue.
        if (!cancelled) setConsentVersion("2026-10-v1");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleAccept = useCallback(async () => {
    if (!accepted || !consentVersion || saving) return;
    setSaving(true);
    setError(null);
    try {
      await acceptConsent(consentVersion);
    } catch (cause) {
      setError(cause);
    } finally {
      setSaving(false);
    }
  }, [accepted, acceptConsent, consentVersion, saving]);

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {}}
      testID="consent-modal"
    >
      <SafeAreaView style={styles.modalOverlay}>
        <View style={styles.modalContent} accessibilityViewIsModal>
          <ScrollView>
            <View>
              <Text style={[styles.title, { color: theme.colors.onSurface }]}>
                {i18n.t("onboarding.consentTitle")}
              </Text>
              <Text style={[styles.content, { color: theme.colors.onSurfaceVariant }]}>
                {i18n.t("onboarding.consentDesc")}
              </Text>

              <TouchableOpacity
                style={styles.privacyButton}
                onPress={() => setShowPrivacy(true)}
                accessibilityLabel={i18n.t("onboarding.consentPrivacy")}
              >
                <Text
                  style={[
                    {
                      color: theme.colors.primary,
                      fontWeight: "600",
                      fontSize: 15,
                      textDecorationLine: "underline",
                    },
                  ]}
                >
                  {i18n.t("onboarding.consentPrivacy")}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.checkboxContainer,
                  {
                    borderColor: accepted ? theme.colors.primary : theme.colors.outline,
                    backgroundColor: accepted ? theme.colors.surface : "transparent",
                  },
                ]}
                onPress={() => setAccepted(!accepted)}
                disabled={saving}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: accepted, disabled: saving }}
                testID="consent-checkbox"
              >
                <View
                  style={[
                    styles.checkbox,
                    accepted ? styles.checkboxChecked : styles.checkboxUnchecked,
                  ]}
                >
                  {accepted && (
                    <Text
                      style={[{ color: theme.colors.onPrimary, fontSize: 16, fontWeight: "700" }]}
                    >
                      ✓
                    </Text>
                  )}
                </View>
                <Text style={[styles.checkboxLabel, { color: theme.colors.onSurface }]}>
                  {i18n.t("onboarding.acceptAndStart")}
                </Text>
              </TouchableOpacity>
            </View>

            {error ? <ErrorState error={error} /> : null}
            <View style={styles.buttonGroup}>
              <PrimaryButton
                label={i18n.t("onboarding.acceptAndStart")}
                style={{ flex: 1 }}
                onPress={handleAccept}
                disabled={!accepted || !consentVersion}
                loading={saving}
                accessibilityLabel={i18n.t("onboarding.acceptAndStart")}
                testID="consent-accept"
              />
            </View>
          </ScrollView>

          <Modal
            visible={showPrivacy}
            animationType="slide"
            transparent
            onRequestClose={() => setShowPrivacy(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <Text style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
                  {i18n.t("onboarding.privacyModalTitle")}
                </Text>
                <ScrollView>
                  <Text style={[styles.modalText, { color: theme.colors.onSurface }]}>
                    {i18n.t("onboarding.privacyModalContent")}
                  </Text>
                </ScrollView>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={() => setShowPrivacy(false)}
                  accessibilityLabel={i18n.t("common.close")}
                >
                  <Text style={[{ color: theme.colors.primary, fontWeight: "600", fontSize: 16 }]}>
                    {i18n.t("common.close")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
