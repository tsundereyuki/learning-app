import type { FlashcardItem } from "@/api/types";
import { SourceRefChip } from "@/components/source/SourceRefChip";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { Text } from "@/components/ui/Typography";
import { haptics } from "@/lib/haptics";
import { elevationStyle } from "@/theme/elevation";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";

interface FlashCardProps {
  card: FlashcardItem;
  sourceId?: string | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * A flip card. Keyed by the card id so the flipped/hint state starts over for
 * every new card instead of leaking the previous card's revealed answer.
 */
export function FlashCard(props: FlashCardProps) {
  return <FlashCardFace key={props.card.id} {...props} />;
}

function FlashCardFace({ card, sourceId, style }: FlashCardProps) {
  const theme = useAppTheme();
  const { colors } = theme;
  const { t } = useTranslation();
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleFlip = () => {
    haptics.light();
    setIsFlipped((flipped) => !flipped);
  };

  return (
    <View style={[styles.wrapper, style]}>
      <Pressable
        testID="flashcard"
        onPress={handleFlip}
        accessibilityRole="button"
        accessibilityLabel={
          isFlipped
            ? t("study.cardBackA11y", { text: card.back })
            : t("study.cardFrontA11y", { text: card.front })
        }
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: isFlipped ? colors.primary : colors.outlineVariant,
            opacity: pressed ? 0.96 : 1,
          },
          elevationStyle("md", theme),
        ]}
      >
        <View style={styles.badgeRow}>
          <Badge
            label={isFlipped ? t("study.cardBack") : t("study.cardFront")}
            tone={isFlipped ? "primary" : "neutral"}
            icon={isFlipped ? "lightbulb-on-outline" : "help-circle-outline"}
          />
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text variant={isFlipped ? "title" : "headline"} style={styles.mainText}>
            {isFlipped ? card.back : card.front}
          </Text>

          {!isFlipped && card.hint ? (
            <View style={styles.hintContainer}>
              {showHint ? (
                <View
                  style={[styles.hintBox, { backgroundColor: colors.surfaceVariant }]}
                  accessibilityLiveRegion="polite"
                >
                  <Icon name="lightbulb-outline" size="md" color="secondary" />
                  <Text variant="bodySmall" tone="muted" style={styles.hintText}>
                    {card.hint}
                  </Text>
                </View>
              ) : (
                <Pressable
                  testID="flashcard-hint"
                  accessibilityRole="button"
                  onPress={(event) => {
                    event.stopPropagation();
                    setShowHint(true);
                  }}
                  hitSlop={8}
                  style={({ pressed }) => [styles.hintButton, pressed && { opacity: 0.7 }]}
                >
                  <Icon name="lightbulb-outline" size="sm" color="primary" />
                  <Text variant="label" tone="primary">
                    {t("study.hint")}
                  </Text>
                </Pressable>
              )}
            </View>
          ) : null}

          {isFlipped && sourceId && card.sourceRefs?.length ? (
            <View style={[styles.refsContainer, { borderTopColor: colors.outlineVariant }]}>
              <Text variant="overline" tone="muted">
                {t("study.sourceReference")}
              </Text>
              <View style={styles.refChips}>
                {card.sourceRefs.map((ref) => (
                  <SourceRefChip
                    key={`${ref.chunkId}-${ref.page ?? "null"}`}
                    sourceRef={ref}
                    sourceId={sourceId}
                  />
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.footer}>
          <Icon name="rotate-3d-variant" size="sm" color="outline" />
          <Text variant="caption" tone="subtle">
            {isFlipped ? t("ui.flipToQuestion") : t("study.flipHint")}
          </Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    minHeight: 300,
  },
  card: {
    flex: 1,
    minHeight: 300,
    borderRadius: tokens.radii.xl,
    borderWidth: 1.5,
    padding: tokens.spacing.xl,
  },
  badgeRow: {
    flexDirection: "row",
    marginBottom: tokens.spacing.lg,
  },
  scrollArea: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  mainText: { textAlign: "center" },
  hintContainer: {
    marginTop: tokens.spacing.xl,
    alignItems: "center",
  },
  hintButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    paddingVertical: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
  },
  hintBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: tokens.spacing.sm,
    padding: tokens.spacing.md,
    borderRadius: tokens.radii.md,
  },
  hintText: { flexShrink: 1 },
  refsContainer: {
    marginTop: tokens.spacing["2xl"],
    borderTopWidth: 1,
    paddingTop: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  refChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.xs,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.xs,
    marginTop: tokens.spacing.md,
  },
});
