import type { FlashcardItem } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { useState } from "react";
import {
  ScrollView,
  type StyleProp,
  StyleSheet,
  TouchableOpacity,
  View,
  type ViewStyle,
} from "react-native";
import { SourceRefChip } from "./SourceRefChip";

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
  const [isFlipped, setIsFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleFlip = () => {
    haptics.light();
    setIsFlipped((flipped) => !flipped);
  };

  return (
    <View style={[styles.wrapper, style]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={handleFlip}
        accessibilityRole="button"
        accessibilityLabel={
          isFlipped
            ? i18n.t("study.cardBackA11y", { text: card.back })
            : i18n.t("study.cardFrontA11y", { text: card.front })
        }
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: isFlipped ? theme.colors.primary : theme.colors.outlineVariant,
            shadowColor: theme.colors.shadow,
          },
        ]}
      >
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.sideBadge,
              {
                backgroundColor: isFlipped
                  ? theme.colors.primaryContainer
                  : theme.colors.surfaceVariant,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color: isFlipped
                    ? theme.colors.onPrimaryContainer
                    : theme.colors.onSurfaceVariant,
                },
              ]}
            >
              {isFlipped ? i18n.t("study.cardBack") : i18n.t("study.cardFront")}
            </Text>
          </View>
          <Text style={[styles.flipHint, { color: theme.colors.onSurfaceVariant }]}>
            {i18n.t("study.flipHint")}
          </Text>
        </View>

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text
            style={[
              styles.mainText,
              { color: theme.colors.onSurface, fontSize: isFlipped ? 20 : 22 },
            ]}
          >
            {isFlipped ? card.back : card.front}
          </Text>

          {!isFlipped && card.hint ? (
            <View style={styles.hintContainer}>
              {showHint ? (
                <Text style={[styles.hintText, { color: theme.colors.secondary }]}>
                  💡 {card.hint}
                </Text>
              ) : (
                <TouchableOpacity
                  onPress={(e) => {
                    e.stopPropagation();
                    setShowHint(true);
                  }}
                  style={styles.hintButton}
                >
                  <Text style={[styles.hintBtnText, { color: theme.colors.secondary }]}>
                    💡 {i18n.t("study.hint")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null}

          {isFlipped && card.sourceRefs?.length ? (
            <View style={styles.refsContainer}>
              <Text style={[styles.refLabel, { color: theme.colors.onSurfaceVariant }]}>
                {i18n.t("study.sourceReference")}:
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
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: "100%",
    minHeight: 280,
  },
  card: {
    flex: 1,
    minHeight: 280,
    borderRadius: tokens.radii["2xl"],
    borderWidth: 2,
    padding: 20,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  badgeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sideBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: tokens.radii.sm,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  flipHint: {
    fontSize: 12,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  mainText: {
    fontWeight: "600",
    lineHeight: 34,
    textAlign: "center",
  },
  hintContainer: {
    marginTop: 20,
    alignItems: "center",
  },
  hintButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  hintBtnText: {
    fontSize: 14,
    fontWeight: "600",
  },
  hintText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: "center",
  },
  refsContainer: {
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(0,0,0,0.06)",
    paddingTop: 12,
  },
  refLabel: {
    fontSize: 12,
    fontWeight: "500",
    marginBottom: 6,
  },
  refChips: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
});
