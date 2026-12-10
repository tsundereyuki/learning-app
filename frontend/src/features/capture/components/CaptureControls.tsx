import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { ChromeButton } from "./ChromeButton";
import { cameraChrome } from "./cameraChrome";

interface CaptureControlsProps {
  photoCount: number;
  canCapture: boolean;
  capturing: boolean;
  onCapture: () => void;
  onFlip: () => void;
  onReview: () => void;
}

/** Bottom row of the camera: flip, shutter and "review" with the page count. */
export function CaptureControls({
  photoCount,
  canCapture,
  capturing,
  onCapture,
  onFlip,
  onReview,
}: CaptureControlsProps) {
  const { colors } = useAppTheme();
  const hasPhotos = photoCount > 0;

  return (
    <View style={styles.row}>
      <View style={styles.side}>
        <ChromeButton
          icon="camera-flip-outline"
          accessibilityLabel={i18n.t("capture.flipCamera")}
          onPress={onFlip}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={i18n.t("capture.takePhoto")}
        accessibilityState={{ disabled: !canCapture, busy: capturing }}
        disabled={!canCapture}
        onPress={onCapture}
        style={[styles.shutter, !canCapture && styles.shutterDisabled]}
      >
        {({ pressed }) => (
          <View style={[styles.shutterInner, pressed && styles.shutterInnerPressed]}>
            {capturing ? <ActivityIndicator color={colors.primary} /> : null}
          </View>
        )}
      </Pressable>

      <View style={[styles.side, styles.sideEnd]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={i18n.t("capture.reviewAction", { count: photoCount })}
          accessibilityState={{ disabled: !hasPhotos }}
          disabled={!hasPhotos}
          onPress={onReview}
          style={({ pressed }) => [
            styles.review,
            { backgroundColor: hasPhotos ? colors.primary : cameraChrome.scrim },
            pressed && styles.reviewPressed,
          ]}
        >
          <Text style={styles.reviewLabel}>{i18n.t("capture.next")}</Text>
          {hasPhotos ? (
            <View style={styles.count}>
              <Text style={[styles.countText, { color: colors.primary }]}>{photoCount}</Text>
            </View>
          ) : (
            <MaterialCommunityIcons
              name="chevron-right"
              size={tokens.iconSize.md}
              color={cameraChrome.muted}
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const SHUTTER = 76;

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.layout.screenPadding,
  },
  side: {
    flex: 1,
    alignItems: "flex-start",
  },
  sideEnd: {
    alignItems: "flex-end",
  },
  shutter: {
    width: SHUTTER,
    height: SHUTTER,
    borderRadius: SHUTTER / 2,
    borderWidth: 4,
    borderColor: cameraChrome.foreground,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterDisabled: {
    opacity: 0.4,
  },
  shutterInner: {
    width: SHUTTER - 16,
    height: SHUTTER - 16,
    borderRadius: (SHUTTER - 16) / 2,
    backgroundColor: cameraChrome.foreground,
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInnerPressed: {
    transform: [{ scale: 0.92 }],
  },
  review: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    minHeight: tokens.layout.minTouchTarget,
    paddingLeft: tokens.spacing.lg,
    paddingRight: tokens.spacing.sm,
    borderRadius: tokens.radii.full,
  },
  reviewPressed: {
    opacity: 0.85,
  },
  reviewLabel: {
    ...tokens.typography.label,
    color: cameraChrome.foreground,
  },
  count: {
    minWidth: 24,
    height: 24,
    paddingHorizontal: 6,
    borderRadius: tokens.radii.full,
    backgroundColor: cameraChrome.foreground,
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    ...tokens.typography.caption,
    fontWeight: "700",
  },
});
