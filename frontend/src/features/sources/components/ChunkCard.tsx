import type { SourceChunk } from "@/api/types";
import { MarkdownLiteText } from "@/components/ui/MarkdownLiteText";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

interface ChunkCardProps {
  chunk: SourceChunk;
  highlighted: boolean;
  onPress: (chunkId: string) => void;
}

/** One extracted text chunk, with its position and page in the source. */
export const ChunkCard = memo(function ChunkCard({ chunk, highlighted, onPress }: ChunkCardProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <Pressable
      onPress={() => onPress(chunk.id)}
      accessibilityState={{ selected: highlighted }}
      style={[styles.card, highlighted && styles.cardHighlighted]}
    >
      <View style={styles.header}>
        <Text style={styles.index}>{i18n.t("source.chunkLabel", { index: chunk.index + 1 })}</Text>
        {chunk.page !== null ? (
          <View style={styles.pageChip}>
            <Text style={styles.pageText}>{i18n.t("source.pageLabel", { page: chunk.page })}</Text>
          </View>
        ) : null}
      </View>
      <MarkdownLiteText content={chunk.text} style={styles.text} selectable />
    </Pressable>
  );
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    card: {
      gap: tokens.spacing.sm,
      padding: tokens.spacing.lg,
      borderRadius: tokens.radii.lg,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    cardHighlighted: {
      borderColor: theme.colors.primary,
      backgroundColor: theme.colors.primaryContainer,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    index: {
      ...tokens.typography.overline,
      color: theme.colors.onSurfaceVariant,
    },
    pageChip: {
      paddingHorizontal: tokens.spacing.sm,
      paddingVertical: tokens.spacing.xxs,
      borderRadius: tokens.radii.full,
      backgroundColor: theme.colors.surfaceVariant,
    },
    pageText: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
    text: {
      ...tokens.typography.body,
      color: theme.colors.onSurface,
    },
  });
