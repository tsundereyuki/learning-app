/**
 * Colors for controls drawn on top of the live camera feed. The feed is always
 * dark-ish and unpredictable, so these stay the same in light and dark mode.
 */
export const cameraChrome = {
  background: "#000000",
  foreground: "#FFFFFF",
  muted: "rgba(255, 255, 255, 0.72)",
  scrim: "rgba(0, 0, 0, 0.45)",
  control: "rgba(255, 255, 255, 0.16)",
  border: "rgba(255, 255, 255, 0.9)",
} as const;
