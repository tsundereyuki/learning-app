import { Text, TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { type ComponentRef, type Ref, forwardRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  type TextInput as RNTextInput,
  StyleSheet,
  View,
} from "react-native";
import { CHAR_COUNT_VISIBLE_FROM, MAX_MESSAGE_CHARS } from "../chatDisplay";

interface ComposerProps {
  value: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  sending: boolean;
  disabled?: boolean;
  bottomInset: number;
}

/** Multiline message box with a send button that doubles as a progress indicator. */
export const Composer = forwardRef(function Composer(
  { value, onChangeText, onSend, sending, disabled, bottomInset }: ComposerProps,
  ref: Ref<ComponentRef<typeof RNTextInput>>,
) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const canSend = value.trim().length > 0 && !sending && !disabled;
  const showCount = value.length >= CHAR_COUNT_VISIBLE_FROM;
  const atLimit = value.length >= MAX_MESSAGE_CHARS;

  return (
    <View style={[styles.container, { paddingBottom: 8 + bottomInset }]}>
      <View style={styles.field}>
        <TextInput
          ref={ref}
          style={styles.input}
          placeholder={i18n.t("chat.placeholder")}
          placeholderTextColor={theme.colors.onSurfaceVariant}
          value={value}
          onChangeText={onChangeText}
          multiline
          maxLength={MAX_MESSAGE_CHARS}
          editable={!disabled}
          textAlignVertical="center"
          accessibilityLabel={i18n.t("chat.messageInputLabel")}
          accessibilityHint={i18n.t("chat.placeholder")}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t("chat.send")}
          accessibilityState={{ disabled: !canSend, busy: sending }}
          disabled={!canSend}
          onPress={onSend}
          hitSlop={4}
          style={({ pressed }) => [
            styles.send,
            !canSend && styles.sendDisabled,
            pressed && canSend && styles.sendPressed,
          ]}
        >
          {sending ? (
            <ActivityIndicator size="small" color={theme.colors.onSurfaceVariant} />
          ) : (
            <MaterialCommunityIcons
              name="arrow-up"
              size={20}
              color={canSend ? theme.colors.onPrimary : theme.colors.onSurfaceVariant}
            />
          )}
        </Pressable>
      </View>
      {showCount ? (
        <Text style={[styles.count, atLimit && styles.countLimit]}>
          {i18n.t("chat.charLimit", { count: value.length, max: MAX_MESSAGE_CHARS })}
        </Text>
      ) : null}
    </View>
  );
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    container: {
      paddingHorizontal: 12,
      paddingTop: 8,
      backgroundColor: theme.colors.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
    },
    field: {
      flexDirection: "row",
      alignItems: "flex-end",
      gap: 8,
      paddingLeft: 16,
      paddingRight: 6,
      paddingVertical: 6,
      borderRadius: tokens.radii["2xl"],
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    input: {
      flex: 1,
      minHeight: 36,
      maxHeight: 140,
      paddingTop: 8,
      paddingBottom: 8,
      fontSize: 15,
      lineHeight: 22,
      color: theme.colors.onSurface,
    },
    send: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primary,
    },
    sendDisabled: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    sendPressed: {
      opacity: 0.85,
    },
    count: {
      alignSelf: "flex-end",
      marginTop: 4,
      marginRight: 8,
      fontSize: 11,
      lineHeight: 14,
      color: theme.colors.onSurfaceVariant,
    },
    countLimit: {
      color: theme.colors.error,
    },
  });
