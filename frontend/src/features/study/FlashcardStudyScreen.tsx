import { completeStudySession, submitFlashcardAnswer } from "@/api/endpoints/study";
import type { CardRating, FlashcardsContent } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import { FlashCard } from "@/components/ui/FlashCard";
import { RatingButtons } from "@/components/ui/RatingButtons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { Modal, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { createStyles } from "./FlashcardStudyScreen.styles";
import { StudyCompleteView } from "./StudyCompleteView";
import { useStudySession } from "./useStudySession";

export default function FlashcardStudyScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { materialId } = useLocalSearchParams<{ materialId: string }>();
  const { material, sessionId, loading, error, reload } = useStudySession(materialId, "flashcards");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<unknown>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [completed, setCompleted] = useState(false);

  const cards = (material?.content as FlashcardsContent | undefined)?.cards ?? [];

  const handleRating = useCallback(
    async (rating: CardRating) => {
      if (!sessionId || submittingRef.current || currentIndex >= cards.length) return;
      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      try {
        await submitFlashcardAnswer(sessionId, { itemId: cards[currentIndex].id, rating });
        const nextIndex = currentIndex + 1;
        if (nextIndex >= cards.length) {
          await completeStudySession(sessionId);
          setCompleted(true);
        } else {
          setCurrentIndex(nextIndex);
        }
        haptics.light();
      } catch (cause) {
        // Keep the current card so the student can rate it again.
        setSubmitError(cause);
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [sessionId, currentIndex, cards],
  );

  const handleExit = useCallback(() => {
    if (completed || currentIndex === 0) {
      router.back();
    } else {
      setShowExitConfirm(true);
    }
  }, [completed, currentIndex]);

  const confirmExit = useCallback(() => {
    setShowExitConfirm(false);
    router.back();
  }, []);

  if (!isAuthenticated) return null;

  const renderHeader = (title: string, closable = true) => (
    <View style={styles.header}>
      {closable ? (
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleExit}
          accessibilityLabel={i18n.t("common.close")}
        >
          <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 40 }} />
      )}
      <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]} numberOfLines={2}>
        {title}
      </Text>
      <View style={{ width: 40 }} />
    </View>
  );

  const screenStyle = [{ backgroundColor: theme.colors.background }, styles.container];

  if (loading) {
    return (
      <SafeAreaView style={screenStyle}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.loading")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("material.flashcardsTitle"))}
        <ErrorState error={error} onRetry={reload} />
      </SafeAreaView>
    );
  }

  if (!material || !sessionId || cards.length === 0) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("material.flashcardsTitle"))}
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.error")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (completed) {
    return (
      <SafeAreaView style={screenStyle}>
        {renderHeader(i18n.t("study.completedTitle"), false)}
        <StudyCompleteView summary={i18n.t("material.cardsCount", { count: cards.length })} />
      </SafeAreaView>
    );
  }

  const currentCard = cards[currentIndex];
  const progress = (currentIndex + 1) / cards.length;
  const cardsRemaining = i18n.t("study.cardsRemaining", {
    count: cards.length - currentIndex - 1,
  });

  return (
    <SafeAreaView style={screenStyle}>
      {renderHeader(material.title)}

      <View style={styles.progressBar}>
        <View
          style={[
            styles.progressFill,
            { backgroundColor: theme.colors.primary, width: `${progress * 100}%` },
          ]}
        />
      </View>
      <Text style={[styles.progressText, { color: theme.colors.onSurfaceVariant }]}>
        {cardsRemaining}
      </Text>

      <View style={styles.cardContainer}>
        <FlashCard card={currentCard} sourceId={material.sourceId} style={{ minHeight: 320 }} />
      </View>

      {submitError ? <ErrorState error={submitError} /> : null}

      {submitting ? (
        <View style={styles.dueInfo}>
          <Text style={[{ color: theme.colors.onSurface }, styles.dueText]}>
            {i18n.t("study.feedbackLoading")}
          </Text>
        </View>
      ) : (
        <RatingButtons onRate={handleRating} />
      )}

      <Modal
        visible={showExitConfirm}
        animationType="slide"
        transparent
        onRequestClose={() => setShowExitConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={[styles.modalTitle, { color: theme.colors.onSurface }]}>
              {i18n.t("common.close")}
            </Text>
            <Text style={[styles.modalText, { color: theme.colors.onSurface }]}>
              {cardsRemaining} {i18n.t("common.cancel")}?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalButtonCancel}
                onPress={() => setShowExitConfirm(false)}
                activeOpacity={0.9}
              >
                <Text style={[{ color: theme.colors.onSurface }, styles.modalButtonTextCancel]}>
                  {i18n.t("common.cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalButtonConfirm}
                onPress={confirmExit}
                activeOpacity={0.9}
              >
                <Text style={[{ color: theme.colors.onSurface }, styles.modalButtonTextConfirm]}>
                  {i18n.t("common.close")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}
