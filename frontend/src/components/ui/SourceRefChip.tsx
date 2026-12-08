import type { SourceRef } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useRouter } from "expo-router";
import { type StyleProp, StyleSheet, TouchableOpacity, type ViewStyle } from "react-native";

interface SourceRefChipProps {
  sourceRef: SourceRef;
  /** The cited source. Without it there is nothing to open, so no chip is shown. */
  sourceId?: string | null;
  style?: StyleProp<ViewStyle>;
}

/** A citation chip that opens the cited chunk of the source text. */
export function SourceRefChip({ sourceRef, sourceId, style }: SourceRefChipProps) {
  const { colors } = useAppTheme();
  const router = useRouter();

  if (!sourceId) return null;

  const handlePress = () => {
    haptics.light();
    router.push({
      pathname: "/source/[id]/text",
      params: { id: sourceId, chunk: sourceRef.chunkId },
    });
  };

  const label =
    sourceRef.page != null ? i18n.t("study.pageRef", { page: sourceRef.page }) : sourceRef.chunkId;

  return (
    <TouchableOpacity
      accessibilityRole="link"
      accessibilityLabel={i18n.t("study.sourceRefLabel", { label })}
      activeOpacity={0.7}
      onPress={handlePress}
      style={[
        styles.chip,
        { backgroundColor: colors.surfaceVariant, borderColor: colors.outlineVariant },
        style,
      ]}
    >
      <Text style={[styles.text, { color: colors.primary }]}>📎 {label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radii.full,
    borderWidth: 1,
    alignSelf: "flex-start",
    marginRight: 6,
    marginBottom: 4,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
