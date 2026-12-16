import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from "react-native";

const DOTS = [0, 1, 2] as const;

/** "Assistant is writing" row shown while a reply is on its way. */
export function TypingIndicator() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let animation: Animated.CompositeAnimation | null = null;
    let cancelled = false;
    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduceMotion) => {
        if (cancelled || reduceMotion) return;
        animation = Animated.loop(
          Animated.timing(progress, {
            toValue: 1,
            duration: 1200,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        );
        animation.start();
      });
    return () => {
      cancelled = true;
      animation?.stop();
    };
  }, [progress]);

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={i18n.t("chat.typing")}
      accessibilityLiveRegion="polite"
    >
      <View style={styles.avatar}>
        <MaterialCommunityIcons
          name="school-outline"
          size={16}
          color={theme.colors.onPrimaryContainer}
        />
      </View>
      <View style={styles.bubble}>
        <View style={styles.dots}>
          {DOTS.map((dot) => {
            const start = dot / 4;
            const opacity = progress.interpolate({
              inputRange: [0, start, start + 0.2, start + 0.4, 1],
              outputRange: [0.3, 0.3, 1, 0.3, 0.3],
            });
            return <Animated.View key={dot} style={[styles.dot, { opacity }]} />;
          })}
        </View>
        <Text style={styles.label}>{i18n.t("chat.typing")}</Text>
      </View>
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    row: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginVertical: 8,
    },
    avatar: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
    },
    bubble: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: tokens.radii.xl,
      borderTopLeftRadius: tokens.radii.sm / 2,
      backgroundColor: theme.colors.surfaceVariant,
    },
    dots: {
      flexDirection: "row",
      gap: 4,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: theme.colors.onSurfaceVariant,
    },
    label: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.onSurfaceVariant,
    },
  });
