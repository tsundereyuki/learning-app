import { Text } from "@/components/ui/Typography";
import { useAppTheme } from "@/theme/useAppTheme";
import type React from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { PrimaryButton } from "./Buttons";

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
  /** An emoji (rendered as text) or any custom element. */
  icon?: React.ReactNode;
  /** A large emoji shown above the icon. */
  illustration?: string;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  style,
  icon,
  illustration,
}: EmptyStateProps) {
  const { colors } = useAppTheme();

  // Conditions are ternaries so an empty string never reaches a <View> as a
  // bare text node, which React Native rejects.
  return (
    <View style={[styles.container, style]}>
      {illustration ? (
        <Text style={[styles.illustration, { color: colors.onSurface }]}>{illustration}</Text>
      ) : null}
      {icon ? (
        <View style={styles.iconContainer}>
          {typeof icon === "string" ? (
            <Text style={[styles.iconText, { color: colors.onSurface }]}>{icon}</Text>
          ) : (
            icon
          )}
        </View>
      ) : null}
      <Text style={[styles.title, { color: colors.onSurface }]}>{title}</Text>
      {description ? (
        <Text style={[styles.description, { color: colors.onSurfaceVariant }]}>{description}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <PrimaryButton label={actionLabel} onPress={onAction} style={styles.actionButton} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 16,
  },
  illustration: {
    fontSize: 48,
    marginBottom: 16,
  },
  iconContainer: {
    marginBottom: 12,
  },
  iconText: {
    fontSize: 42,
    lineHeight: 50,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 20,
    maxWidth: 320,
  },
  actionButton: {
    minWidth: 160,
  },
});
