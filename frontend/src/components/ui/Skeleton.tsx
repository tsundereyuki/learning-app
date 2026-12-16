import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  type DimensionValue,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** A placeholder block shown while content loads. Pulses unless reduce motion is on. */
export function Skeleton({
  width = "100%",
  height = 16,
  radius = tokens.radii.sm,
  style,
}: SkeletonProps) {
  const { colors } = useAppTheme();
  const opacity = useRef(new Animated.Value(1)).current;
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, reduceMotion]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: radius, backgroundColor: colors.surfaceVariant, opacity },
        style,
      ]}
    />
  );
}

interface SkeletonListProps {
  /** Number of placeholder rows. */
  rows?: number;
  style?: StyleProp<ViewStyle>;
}

/** A list-shaped loading placeholder (icon + two lines per row). */
export function SkeletonList({ rows = 3, style }: SkeletonListProps) {
  return (
    <View style={[styles.list, style]} testID="skeleton-list">
      {Array.from({ length: rows }, (_, index) => `row-${index}`).map((key) => (
        <View key={key} style={styles.row}>
          <Skeleton width={40} height={40} radius={tokens.radii.md} />
          <View style={styles.lines}>
            <Skeleton width="70%" height={14} />
            <Skeleton width="45%" height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: tokens.spacing.lg },
  row: { flexDirection: "row", alignItems: "center", gap: tokens.spacing.md },
  lines: { flex: 1, gap: tokens.spacing.sm },
});
