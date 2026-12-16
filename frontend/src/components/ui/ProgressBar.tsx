import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

interface ProgressBarProps {
  /** Progress from 0 to 1. Values outside the range are clamped. */
  value: number;
  /** Track height in points. */
  height?: number;
  /** Fill color; defaults to the primary color. */
  color?: string;
  accessibilityLabel?: string;
  /** Hide from screen readers when a parent already announces the progress. */
  decorative?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A thin determinate progress bar. */
export function ProgressBar({
  value,
  height = 6,
  color,
  accessibilityLabel,
  decorative = false,
  style,
  testID,
}: ProgressBarProps) {
  const { colors } = useAppTheme();
  const clamped = Number.isFinite(value) ? Math.min(Math.max(value, 0), 1) : 0;
  return (
    <View
      testID={testID}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : "progressbar"}
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={
        decorative ? undefined : { min: 0, max: 100, now: Math.round(clamped * 100) }
      }
      style={[
        styles.track,
        { height, borderRadius: height / 2, backgroundColor: colors.surfaceVariant },
        style,
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${clamped * 100}%`,
            borderRadius: height / 2,
            backgroundColor: color ?? colors.primary,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: "hidden", alignSelf: "stretch", borderRadius: tokens.radii.full },
  fill: { height: "100%" },
});
