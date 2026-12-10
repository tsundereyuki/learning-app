import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from "react-native";

interface DeleteSourceDialogProps {
  visible: boolean;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: (keepMaterials: boolean) => void;
}

/** Confirmation for deleting a source, with the option to keep generated materials. */
export function DeleteSourceDialog({
  visible,
  deleting,
  onCancel,
  onConfirm,
}: DeleteSourceDialogProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [keepMaterials, setKeepMaterials] = useState(false);

  useEffect(() => {
    if (visible) setKeepMaterials(false);
  }, [visible]);

  const dismiss = () => {
    if (!deleting) onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={dismiss}
          accessibilityRole="button"
          accessibilityLabel={i18n.t("common.cancel")}
        />
        <View style={styles.dialog} accessibilityViewIsModal>
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons
              name="trash-can-outline"
              size={tokens.iconSize.lg}
              color={theme.colors.error}
            />
          </View>
          <Text style={styles.title} accessibilityRole="header">
            {i18n.t("source.deleteConfirmTitle")}
          </Text>
          <Text style={styles.message}>{i18n.t("source.deleteConfirmDesc")}</Text>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: keepMaterials, disabled: deleting }}
            accessibilityLabel={i18n.t("source.keepMaterials")}
            disabled={deleting}
            onPress={() => setKeepMaterials((keep) => !keep)}
            style={styles.checkboxRow}
          >
            <View style={[styles.checkbox, keepMaterials && styles.checkboxChecked]}>
              {keepMaterials ? (
                <MaterialCommunityIcons name="check" size={16} color={theme.colors.onPrimary} />
              ) : null}
            </View>
            <Text style={styles.checkboxLabel}>{i18n.t("source.keepMaterials")}</Text>
          </Pressable>

          <View style={styles.buttons}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: deleting }}
              disabled={deleting}
              onPress={dismiss}
              style={({ pressed }) => [styles.button, styles.cancel, pressed && styles.pressed]}
            >
              <Text style={styles.cancelLabel}>{i18n.t("common.cancel")}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("common.delete")}
              accessibilityState={{ disabled: deleting, busy: deleting }}
              disabled={deleting}
              onPress={() => onConfirm(keepMaterials)}
              style={({ pressed }) => [styles.button, styles.confirm, pressed && styles.pressed]}
            >
              {deleting ? (
                <ActivityIndicator color={theme.colors.onError} />
              ) : (
                <Text style={styles.confirmLabel}>{i18n.t("common.delete")}</Text>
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
    overlay: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      padding: tokens.layout.screenPadding,
      backgroundColor: theme.colors.scrim ?? "rgba(0, 0, 0, 0.5)",
    },
    dialog: {
      width: "100%",
      maxWidth: 400,
      gap: tokens.spacing.md,
      padding: tokens.spacing["2xl"],
      borderRadius: tokens.radii.xl,
      backgroundColor: theme.colors.surface,
    },
    iconCircle: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.errorContainer,
    },
    title: {
      ...tokens.typography.title,
      color: theme.colors.onSurface,
    },
    message: {
      ...tokens.typography.body,
      color: theme.colors.onSurfaceVariant,
    },
    checkboxRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.md,
      paddingVertical: tokens.spacing.sm,
    },
    checkbox: {
      width: 22,
      height: 22,
      borderRadius: tokens.radii.xs,
      borderWidth: 2,
      borderColor: theme.colors.outline,
      alignItems: "center",
      justifyContent: "center",
    },
    checkboxChecked: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primary,
    },
    checkboxLabel: {
      ...tokens.typography.bodySmall,
      color: theme.colors.onSurface,
      flex: 1,
    },
    buttons: {
      flexDirection: "row",
      gap: tokens.spacing.md,
      marginTop: tokens.spacing.sm,
    },
    button: {
      flex: 1,
      minHeight: tokens.layout.controlHeight,
      borderRadius: tokens.radii.full,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: tokens.spacing.lg,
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
    cancelLabel: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
    },
    confirmLabel: {
      ...tokens.typography.label,
      color: theme.colors.onError,
    },
  });
