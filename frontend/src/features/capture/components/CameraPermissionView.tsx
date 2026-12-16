import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Linking, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface CameraPermissionViewProps {
  /** False once the system no longer shows the prompt; only Settings can help then. */
  canAskAgain: boolean;
  onRequest: () => void;
  onClose: () => void;
  onImportInstead: () => void;
}

/** Explains why the camera is needed and offers the next step. */
export function CameraPermissionView({
  canAskAgain,
  onRequest,
  onClose,
  onImportInstead,
}: CameraPermissionViewProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.iconCircle}>
          <MaterialCommunityIcons
            name="camera-off-outline"
            size={tokens.iconSize.xl}
            color={theme.colors.onPrimaryContainer}
          />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {i18n.t("capture.cameraDeniedTitle")}
        </Text>
        <Text style={styles.description}>{i18n.t("capture.cameraDeniedDesc")}</Text>
        <View style={styles.actions}>
          {canAskAgain ? (
            <PrimaryButton label={i18n.t("capture.allowCamera")} onPress={onRequest} />
          ) : (
            <PrimaryButton
              label={i18n.t("capture.openSettings")}
              onPress={() => void Linking.openSettings()}
            />
          )}
          <SecondaryButton label={i18n.t("capture.importInstead")} onPress={onImportInstead} />
          <SecondaryButton
            label={i18n.t("common.close")}
            onPress={onClose}
            style={styles.closeButton}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    content: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: tokens.spacing["3xl"],
      gap: tokens.spacing.md,
    },
    iconCircle: {
      width: 72,
      height: 72,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
      marginBottom: tokens.spacing.sm,
    },
    title: {
      ...tokens.typography.title,
      color: theme.colors.onSurface,
      textAlign: "center",
    },
    description: {
      ...tokens.typography.body,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
      maxWidth: 360,
    },
    actions: {
      alignSelf: "stretch",
      gap: tokens.spacing.md,
      marginTop: tokens.spacing.xl,
    },
    closeButton: {
      borderWidth: 0,
    },
  });
