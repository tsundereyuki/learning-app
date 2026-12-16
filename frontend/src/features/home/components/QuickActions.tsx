import { Text } from "@/components/ui/Typography";
import type { IconName } from "@/features/library/itemIcons";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

function ActionCard({
  icon,
  label,
  hint,
  primary,
  onPress,
  testID,
}: {
  icon: IconName;
  label: string;
  hint: string;
  primary?: boolean;
  onPress: () => void;
  testID: string;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const fg = primary ? theme.colors.onPrimary : theme.colors.onSurface;
  const sub = primary ? theme.colors.onPrimary : theme.colors.onSurfaceVariant;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      testID={testID}
      style={({ pressed }) => [
        styles.card,
        primary ? styles.cardPrimary : styles.cardSecondary,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.iconWrap, primary ? styles.iconPrimary : styles.iconSecondary]}>
        <MaterialCommunityIcons
          name={icon}
          size={tokens.iconSize.lg}
          color={primary ? theme.colors.onPrimary : theme.colors.primary}
        />
      </View>
      <View>
        <Text variant="bodyStrong" style={{ color: fg }} numberOfLines={1}>
          {label}
        </Text>
        <Text variant="caption" style={[{ color: sub }, primary && styles.hintPrimary]}>
          {hint}
        </Text>
      </View>
    </Pressable>
  );
}

export function QuickActions() {
  return (
    <View style={stylesStatic.row}>
      <ActionCard
        primary
        icon="line-scan"
        label={i18n.t("home.scanAction")}
        hint={i18n.t("home.scanHint")}
        onPress={() => router.push("/capture")}
        testID="home-scan"
      />
      <ActionCard
        icon="file-upload-outline"
        label={i18n.t("home.importAction")}
        hint={i18n.t("home.importHint")}
        onPress={() => router.push("/import")}
        testID="home-import"
      />
    </View>
  );
}

const stylesStatic = StyleSheet.create({
  row: { flexDirection: "row", gap: tokens.spacing.md },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      flex: 1,
      gap: tokens.spacing.md,
      padding: tokens.spacing.lg,
      borderRadius: tokens.radii.lg,
      minHeight: 128,
      justifyContent: "space-between",
    },
    cardPrimary: {
      backgroundColor: theme.colors.primary,
      shadowColor: theme.colors.shadow,
      ...tokens.elevation.md,
    },
    cardSecondary: {
      backgroundColor: theme.colors.surface,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
    },
    pressed: { opacity: 0.85 },
    iconWrap: {
      width: 40,
      height: 40,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    iconPrimary: { backgroundColor: "rgba(255, 255, 255, 0.18)" },
    iconSecondary: { backgroundColor: theme.colors.primaryContainer },
    hintPrimary: { opacity: 0.85 },
  });
