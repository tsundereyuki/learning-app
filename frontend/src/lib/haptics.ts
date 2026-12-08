import * as Haptics from "expo-haptics";

/** Run a haptic effect, ignoring platforms without haptics support. */
async function play(effect: () => Promise<void>): Promise<void> {
  try {
    await effect();
  } catch {
    // Unsupported platform: haptics are optional feedback.
  }
}

const impact = (style: Haptics.ImpactFeedbackStyle) => () => play(() => Haptics.impactAsync(style));
const notify = (type: Haptics.NotificationFeedbackType) => () =>
  play(() => Haptics.notificationAsync(type));

export const haptics = {
  light: impact(Haptics.ImpactFeedbackStyle.Light),
  medium: impact(Haptics.ImpactFeedbackStyle.Medium),
  heavy: impact(Haptics.ImpactFeedbackStyle.Heavy),
  success: notify(Haptics.NotificationFeedbackType.Success),
  warning: notify(Haptics.NotificationFeedbackType.Warning),
  error: notify(Haptics.NotificationFeedbackType.Error),
};
