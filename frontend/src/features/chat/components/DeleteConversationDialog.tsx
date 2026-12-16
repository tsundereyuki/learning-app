import { localizeError } from "@/api/errors";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";

interface DeleteConversationDialogProps {
  visible: boolean;
  deleting: boolean;
  error: unknown;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteConversationDialog({
  visible,
  deleting,
  error,
  onCancel,
  onConfirm,
}: DeleteConversationDialogProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const close = () => {
    if (!deleting) onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.icon}>
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={22}
              color={theme.colors.onErrorContainer}
            />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            {i18n.t("chat.deleteTitle")}
          </Text>
          <Text style={styles.message}>{i18n.t("chat.deleteConfirm")}</Text>
          {error ? (
            <View style={styles.error} accessibilityRole="alert">
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={16}
                color={theme.colors.onErrorContainer}
              />
              <Text style={styles.errorText}>{localizeError(error)}</Text>
            </View>
          ) : null}
          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("common.cancel")}
              disabled={deleting}
              onPress={onCancel}
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
            >
              <Text style={styles.cancelText}>{i18n.t("common.cancel")}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("chat.deleteTitle")}
              accessibilityState={{ disabled: deleting, busy: deleting }}
              disabled={deleting}
              onPress={onConfirm}
              style={({ pressed }) => [styles.button, styles.confirm, pressed && styles.pressed]}
            >
              {deleting ? (
                <ActivityIndicator size="small" color={theme.colors.onError} />
              ) : (
                <Text style={styles.confirmText}>{i18n.t("common.delete")}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      backgroundColor: "rgba(0, 0, 0, 0.45)",
    },
    dialog: {
      width: "100%",
      maxWidth: 360,
      padding: 24,
      borderRadius: tokens.radii["2xl"],
      backgroundColor: theme.colors.surface,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.errorContainer,
      marginBottom: 16,
    },
    title: {
      fontSize: 18,
      lineHeight: 26,
      fontWeight: "700",
      color: theme.colors.onSurface,
      marginBottom: 8,
    },
    message: {
      fontSize: 14,
      lineHeight: 22,
      color: theme.colors.onSurfaceVariant,
    },
    error: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginTop: 16,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.errorContainer,
    },
    errorText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 20,
      color: theme.colors.onErrorContainer,
    },
    actions: {
      flexDirection: "row",
      gap: 12,
      marginTop: 24,
    },
    button: {
      flex: 1,
      minHeight: 48,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: tokens.radii.full,
      paddingHorizontal: 16,
    },
    cancel: {
      borderWidth: 1,
      borderColor: theme.colors.outline,
    },
    confirm: {
      backgroundColor: theme.colors.error,
    },
    pressed: {
      opacity: 0.85,
    },
    cancelText: {
      fontSize: 15,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    confirmText: {
      fontSize: 15,
      fontWeight: "700",
      color: theme.colors.onError,
    },
  });
