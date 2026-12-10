import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";
import type { IconName } from "../sourceDisplay";

interface ImportOptionCardProps {
  icon: IconName;
  title: string;
  description: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Large tappable row that opens a picker on the import screen. */
export function ImportOptionCard({
  icon,
  title,
  description,
  onPress,
  disabled,
}: ImportOptionCardProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.card,
        pressed && styles.cardPressed,
        disabled && styles.cardDisabled,
      ]}
    >
      <View style={styles.iconTile}>
        <MaterialCommunityIcons
          name={icon}
          size={tokens.iconSize.lg}
          color={theme.colors.onPrimaryContainer}
        />
      </View>
      <View style={styles.body}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
      </View>
      <MaterialCommunityIcons
        name="chevron-right"
        size={tokens.iconSize.lg}
        color={theme.colors.outline}
      />
    </Pressable>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      alignItems: "center",
      gap: tokens.spacing.lg,
      padding: tokens.spacing.lg,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    cardPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    cardDisabled: {
      opacity: 0.5,
    },
    iconTile: {
      width: 48,
      height: 48,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    body: {
      flex: 1,
      gap: tokens.spacing.xxs,
    },
    title: {
      ...tokens.typography.bodyStrong,
      color: theme.colors.onSurface,
    },
    description: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
  });
