import { Text } from "@/components/ui/Typography";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { Image, StyleSheet, View } from "react-native";

const APP_ICON = require("../../../assets/study-icon.png");

/** App icon with the product name, used on launch, intro and sign-in screens. */
export function BrandMark({ size = 64, showName = true }: { size?: number; showName?: boolean }) {
  const theme = useAppTheme();
  return (
    <View style={styles.row} accessible accessibilityRole="image" accessibilityLabel="NoteSpark">
      <Image
        source={APP_ICON}
        style={[styles.icon, { width: size, height: size, borderRadius: size * 0.24 }]}
        accessibilityIgnoresInvertColors
      />
      {showName ? (
        <Text variant="title" style={[styles.name, { color: theme.colors.onBackground }]}>
          NoteSpark
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  icon: {
    overflow: "hidden",
  },
  name: {
    letterSpacing: 0.2,
  },
});
