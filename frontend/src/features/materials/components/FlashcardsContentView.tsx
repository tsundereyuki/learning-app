import type { FlashcardsContent } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";
import { SectionHeading } from "./SectionHeading";
import { SourceRefList } from "./SourceRefList";

interface FlashcardsContentViewProps {
  content: FlashcardsContent;
  sourceId: string | null;
}

/** Read-only list of every card (front, back and hint). */
export function FlashcardsContentView({ content, sourceId }: FlashcardsContentViewProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const cards = content.cards ?? [];

  return (
    <View>
      <SectionHeading
        title={i18n.t("material.allCards")}
        trailing={
          <Text style={styles.count}>{i18n.t("material.cardsCount", { count: cards.length })}</Text>
        }
      />
      {cards.map((card, index) => (
        <View key={card.id} style={styles.card} testID={`flashcard-item-${card.id}`}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIndex}>{index + 1}</Text>
          </View>
          <Text style={styles.label}>{i18n.t("material.front")}</Text>
          <Text style={styles.front}>{card.front}</Text>
          <View style={styles.divider} />
          <Text style={styles.label}>{i18n.t("material.back")}</Text>
          <Text style={styles.back}>{card.back}</Text>
          {card.hint ? (
            <View style={styles.hintRow}>
              <MaterialCommunityIcons
                name="lightbulb-outline"
                size={16}
                color={theme.colors.onSurfaceVariant}
                accessibilityLabel={i18n.t("study.hint")}
              />
              <Text style={styles.hint}>{card.hint}</Text>
            </View>
          ) : null}
          <SourceRefList refs={card.sourceRefs} sourceId={sourceId} />
        </View>
      ))}
    </View>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    count: {
      fontSize: 13,
      color: theme.colors.onSurfaceVariant,
    },
    card: {
      borderRadius: tokens.radii.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
      padding: 16,
      marginBottom: 12,
    },
    cardHeader: {
      flexDirection: "row",
      justifyContent: "flex-end",
      position: "absolute",
      top: 12,
      right: 16,
    },
    cardIndex: {
      fontSize: 12,
      fontWeight: "600",
      color: theme.colors.onSurfaceVariant,
    },
    label: {
      fontSize: 11,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: theme.colors.onSurfaceVariant,
      marginBottom: 4,
    },
    front: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: theme.colors.outlineVariant,
      marginVertical: 12,
    },
    back: {
      fontSize: 15,
      lineHeight: 23,
      color: theme.colors.onSurface,
    },
    hintRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      marginTop: 12,
    },
    hint: {
      flex: 1,
      fontSize: 13,
      lineHeight: 20,
      color: theme.colors.onSurfaceVariant,
    },
  });
