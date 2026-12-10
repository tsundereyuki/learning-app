import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { StyleSheet, View } from "react-native";

/** First word of a display name ("Somchai Jaidee" -> "Somchai"). */
export function firstName(displayName: string | null | undefined): string {
  return displayName?.trim().split(/\s+/)[0] ?? "";
}

export function HomeGreeting({ displayName }: { displayName?: string | null }) {
  const name = firstName(displayName);
  return (
    <View style={styles.container}>
      <Text variant="headline" accessibilityRole="header" numberOfLines={2}>
        {name ? i18n.t("home.greeting", { name }) : i18n.t("navigation.home")}
      </Text>
      <Text variant="body" tone="muted">
        {i18n.t("home.subtitle")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: tokens.spacing.xxs, marginBottom: tokens.spacing.xl },
});
