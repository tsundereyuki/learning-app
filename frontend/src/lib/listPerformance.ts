import { Platform } from "react-native";

/**
 * FlatList settings that keep long lists smooth on low-end Android phones:
 * render a screenful first, then small batches, and keep fewer off-screen rows.
 */
export const listPerformance = {
  initialNumToRender: 8,
  maxToRenderPerBatch: 6,
  updateCellsBatchingPeriod: 50,
  windowSize: 7,
  removeClippedSubviews: Platform.OS === "android",
} as const;
