import type { SourceRef } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet } from "react-native";

interface CitationChipProps {
  sourceRef: SourceRef;
  sourceId: string;
  index: number;
}

/** A numbered citation that opens the cited passage of the source document. */
export function CitationChip({ sourceRef, sourceId, index }: CitationChipProps) {
  const { colors } = useAppTheme();
  const label =
    sourceRef.page != null
      ? i18n.t("study.pageRef", { page: sourceRef.page })
      : i18n.t("chat.citationNumber", { number: index + 1 });

  const open = () => {
    haptics.light();
    router.push({
      pathname: "/source/[id]/text",
      params: { id: sourceId, chunk: sourceRef.chunkId },
    });
  };

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={i18n.t("study.sourceRefLabel", { label })}
      accessibilityHint={sourceRef.quote ?? undefined}
      onPress={open}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: pressed ? colors.surfaceVariant : colors.surface,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <MaterialCommunityIcons name="file-document-outline" size={14} color={colors.primary} />
      <Text style={[styles.text, { color: colors.primary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    minHeight: 32,
    paddingHorizontal: 10,
    borderRadius: tokens.radii.full,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
});
