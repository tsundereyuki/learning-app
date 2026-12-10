import { Text } from "@/components/ui/Typography";
import { elevationStyle } from "@/theme/elevation";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import { Button } from "./Buttons";
import { Icon, type IconName } from "./Icon";
import { TextField } from "./TextField";
import { useKeyboardHeight } from "./useKeyboardHeight";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  /**
   * When set, the user has to type this exact text before the confirm button
   * becomes active (contract Section 8: type-to-confirm "DELETE").
   */
  requiredConfirmText?: string;
  /** Overrides the "Type X to confirm" prompt shown above the input. */
  confirmTextPrompt?: string;
  /** Shows a spinner on the confirm button and blocks both actions. */
  loading?: boolean;
  /** Icon shown above the title. Defaults to a warning icon for destructive dialogs. */
  icon?: IconName;
  onConfirm: () => void;
  onCancel: () => void;
}

/** A modal asking the user to confirm (or cancel) an action. */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  isDestructive = false,
  requiredConfirmText,
  confirmTextPrompt,
  loading = false,
  icon,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const theme = useAppTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const [typedText, setTypedText] = useState("");
  const keyboardHeight = useKeyboardHeight(visible && Boolean(requiredConfirmText));

  useEffect(() => {
    if (!visible) setTypedText("");
  }, [visible]);

  // Trim so a stray trailing space from the keyboard does not block the action.
  const canConfirm = !requiredConfirmText || typedText.trim() === requiredConfirmText;
  const headerIcon = icon ?? (isDestructive ? "alert-outline" : undefined);

  const cancel = () => {
    if (!loading) onCancel();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={cancel}
      statusBarTranslucent
    >
      <View
        style={[
          styles.backdrop,
          { backgroundColor: colors.scrim, paddingBottom: tokens.spacing["2xl"] + keyboardHeight },
        ]}
      >
        {/* Tapping outside the dialog cancels it, like a native alert sheet. */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={cancel}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
        <View
          accessibilityViewIsModal
          accessibilityRole="alert"
          style={[styles.dialog, { backgroundColor: colors.surface }, elevationStyle("lg", theme)]}
        >
          {headerIcon ? (
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: isDestructive ? colors.errorContainer : colors.primaryContainer,
                },
              ]}
            >
              <Icon
                name={headerIcon}
                size="lg"
                color={isDestructive ? colors.error : colors.primary}
              />
            </View>
          ) : null}
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          <Text variant="body" tone="muted">
            {message}
          </Text>

          {requiredConfirmText ? (
            <TextField
              label={confirmTextPrompt ?? t("ui.typeToConfirm", { text: requiredConfirmText })}
              value={typedText}
              onChangeText={setTypedText}
              placeholder={requiredConfirmText}
              autoCapitalize="characters"
              autoCorrect={false}
              editable={!loading}
              testID="confirm-dialog-input"
            />
          ) : null}

          <View style={styles.actions}>
            <Button
              variant="ghost"
              label={cancelLabel ?? t("common.cancel")}
              onPress={cancel}
              disabled={loading}
              testID="confirm-dialog-cancel"
              style={styles.action}
            />
            <Button
              variant={isDestructive ? "destructive" : "primary"}
              label={confirmLabel ?? t("common.ok")}
              onPress={onConfirm}
              disabled={!canConfirm}
              loading={loading}
              testID="confirm-dialog-confirm"
              style={styles.action}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacing["2xl"],
  },
  dialog: {
    width: "100%",
    maxWidth: 400,
    borderRadius: tokens.radii.xl,
    padding: tokens.spacing["2xl"],
    gap: tokens.spacing.md,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: tokens.radii.full,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.sm,
  },
  action: { minWidth: 96 },
});
