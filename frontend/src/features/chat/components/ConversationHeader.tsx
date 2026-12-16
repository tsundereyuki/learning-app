import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import type { IconName } from "../chatDisplay";

interface HeaderActionProps {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}

function HeaderAction({ icon, label, onPress, color, disabled }: HeaderActionProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}
    >
      <MaterialCommunityIcons name={icon} size={24} color={color ?? theme.colors.onSurface} />
    </Pressable>
  );
}

interface ConversationHeaderProps {
  title: string;
  subtitle?: string | null;
  icon?: IconName;
  onBack: () => void;
  onDelete?: () => void;
  deleteDisabled?: boolean;
}

/** Top bar of a conversation: back, title with context line, delete. */
export function ConversationHeader({
  title,
  subtitle,
  icon,
  onBack,
  onDelete,
  deleteDisabled,
}: ConversationHeaderProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <View style={styles.header}>
      <HeaderAction icon="chevron-left" label={i18n.t("chat.back")} onPress={onBack} />
      <View style={styles.titleBlock}>
        {icon ? (
          <View style={styles.avatar}>
            <MaterialCommunityIcons name={icon} size={18} color={theme.colors.onPrimaryContainer} />
          </View>
        ) : null}
        <View style={styles.titleText}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {onDelete ? (
        <HeaderAction
          icon="trash-can-outline"
          label={i18n.t("common.delete")}
          onPress={onDelete}
          color={theme.colors.onSurfaceVariant}
          disabled={deleteDisabled}
        />
      ) : (
        <View style={styles.actionPlaceholder} />
      )}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      paddingHorizontal: 8,
      paddingVertical: 8,
      minHeight: 56,
      backgroundColor: theme.colors.background,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outlineVariant,
    },
    action: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: "center",
      justifyContent: "center",
    },
    actionPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    actionPlaceholder: {
      width: 44,
      height: 44,
    },
    titleBlock: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minWidth: 0,
    },
    avatar: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    titleText: {
      flex: 1,
      minWidth: 0,
    },
    title: {
      fontSize: 16,
      lineHeight: 22,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    subtitle: {
      fontSize: 12,
      lineHeight: 16,
      color: theme.colors.onSurfaceVariant,
    },
  });
