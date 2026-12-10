import { localizeError } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { SecondaryButton } from "@/components/ui/Buttons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ScreenHeader } from "@/features/library/components/ListPrimitives";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Alert, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type Option, OptionGroup } from "./components/OptionGroup";
import { ProfileCard } from "./components/ProfileCard";
import { SettingsRow } from "./components/SettingsRow";
import { SettingsDivider, SettingsSection } from "./components/SettingsSection";
import { appVersion, useSettingsActions } from "./useSettingsActions";

const CONTENT_LANGUAGES = ["auto", "th", "en"] as const;
const LEVELS = ["primary", "lower_secondary", "upper_secondary", "university", "general"] as const;
const THEMES = ["system", "light", "dark"] as const;

function options<V extends string>(values: readonly V[], prefix: string): Option<V>[] {
  return values.map((value) => ({ value, label: i18n.t(`${prefix}.${value}`) }));
}

export default function SettingsScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, isGuest } = useAuth();
  const actions = useSettingsActions();

  if (!user) return null;

  const preferences = user.preferences;
  const consentGiven = Boolean(user.consent?.aiProcessing);
  const version = appVersion();

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + tokens.spacing.lg,
          paddingBottom: insets.bottom + tokens.spacing["3xl"],
        },
      ]}
    >
      <ScreenHeader title={i18n.t("settings.title")} subtitle={i18n.t("settings.subtitle")} />

      {actions.error ? (
        <Banner
          variant="error"
          style={styles.banner}
          message={
            actions.error.kind === "preference"
              ? i18n.t("settings.saveFailed")
              : localizeError(actions.error.cause)
          }
        />
      ) : null}

      <SettingsSection title={i18n.t("settings.sectionAccount")}>
        <ProfileCard user={user} isGuest={isGuest} />
        <View style={styles.signOut}>
          <SecondaryButton
            label={i18n.t("settings.signOut")}
            onPress={actions.handleSignOut}
            loading={actions.signingOut}
            disabled={actions.signingOut || actions.deleting}
            icon={
              actions.signingOut ? undefined : (
                <MaterialCommunityIcons name="logout" size={18} color={theme.colors.primary} />
              )
            }
            testID="settings-logout"
          />
        </View>
      </SettingsSection>

      <SettingsSection title={i18n.t("settings.sectionPreferences")}>
        <OptionGroup
          label={i18n.t("settings.uiLanguage")}
          options={[
            { value: "th", label: i18n.t("onboarding.languageThai") },
            { value: "en", label: i18n.t("onboarding.languageEnglish") },
          ]}
          value={preferences?.uiLanguage}
          onChange={(uiLanguage) => void actions.updatePreference({ uiLanguage })}
        />
        <SettingsDivider />
        <OptionGroup
          label={i18n.t("settings.contentLanguage")}
          options={options(CONTENT_LANGUAGES, "enums.contentLanguages")}
          value={preferences?.contentLanguage}
          onChange={(contentLanguage) => void actions.updatePreference({ contentLanguage })}
        />
        <SettingsDivider />
        <OptionGroup
          label={i18n.t("settings.studyLevel")}
          options={options(LEVELS, "enums.levels")}
          value={preferences?.level}
          onChange={(level) => void actions.updatePreference({ level })}
        />
        <SettingsDivider />
        <OptionGroup
          label={i18n.t("settings.theme")}
          options={options(THEMES, "enums.themes")}
          value={preferences?.theme}
          onChange={(themeMode) => void actions.updatePreference({ theme: themeMode })}
        />
      </SettingsSection>

      <SettingsSection title={i18n.t("settings.sectionPrivacy")}>
        <SettingsRow
          icon={consentGiven ? "shield-check-outline" : "shield-off-outline"}
          title={i18n.t("settings.consentStatus")}
          description={
            consentGiven
              ? i18n.t("settings.consentAccepted")
              : i18n.t("settings.consentNotAccepted")
          }
        />
        <SettingsDivider />
        <SettingsRow
          icon="file-document-outline"
          title={i18n.t("settings.privacyDetails")}
          description={i18n.t("settings.privacyHint")}
          onPress={() =>
            Alert.alert(i18n.t("settings.privacyDetails"), i18n.t("onboarding.privacyModalContent"))
          }
        />
      </SettingsSection>

      <SettingsSection title={i18n.t("settings.sectionDanger")}>
        <SettingsRow
          icon="delete-forever-outline"
          title={i18n.t("settings.deleteAllData")}
          description={i18n.t("settings.deleteAllHint")}
          onPress={actions.openDeleteConfirm}
          disabled={actions.deleting || actions.signingOut}
          destructive
          testID="settings-delete-all"
        />
      </SettingsSection>

      <SettingsSection title={i18n.t("settings.sectionAbout")}>
        <SettingsRow
          icon="information-outline"
          title={i18n.t("settings.version")}
          value={version ?? "-"}
        />
        {actions.apiVersion ? (
          <>
            <SettingsDivider />
            <SettingsRow
              icon="server-outline"
              title={i18n.t("settings.apiVersion")}
              value={actions.apiVersion}
            />
          </>
        ) : null}
      </SettingsSection>

      <ConfirmDialog
        visible={actions.showDeleteConfirm}
        title={i18n.t("settings.deleteAllData")}
        message={i18n.t("settings.deleteConfirmPrompt")}
        confirmLabel={actions.deleting ? i18n.t("common.loading") : i18n.t("common.delete")}
        cancelLabel={i18n.t("common.cancel")}
        requiredConfirmText="DELETE"
        onConfirm={() => void actions.handleDeleteAll()}
        onCancel={actions.closeDeleteConfirm}
        isDestructive
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: tokens.layout.screenPadding },
  banner: { marginBottom: tokens.spacing.lg },
  signOut: { paddingHorizontal: tokens.spacing.lg, paddingBottom: tokens.spacing.lg },
});
