import type { FlashcardsContent, Material } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { FlashCard } from "@/components/ui/FlashCard";
import { RatingButtons } from "@/components/ui/RatingButtons";
import { Text } from "@/components/ui/Typography";
import { LoadingView } from "@/features/materials/components/LoadingView";
import { goBackOr } from "@/features/materials/navigation";
import i18n from "@/i18n";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { StudyCompleteView } from "./StudyCompleteView";
import { StudyFrame } from "./components/StudyFrame";
import { StudyProgressBar } from "./components/StudyProgressBar";
import { ratingTiles } from "./studyDisplay";
import { tallyRatings } from "./studyScore";
import { useFlashcardSession } from "./useFlashcardSession";
import { useStudySession } from "./useStudySession";

export default function FlashcardStudyScreen() {
  const { isAuthenticated } = useAuth();
  const { materialId } = useLocalSearchParams<{ materialId: string }>();
  const session = useStudySession(materialId, "flashcards");

  if (!isAuthenticated) return null;

  const leave = () => goBackOr(materialId ? `/material/${materialId}` : "/");
  const eyebrow = i18n.t("material.flashcardsTitle");

  if (session.loading) {
    return (
      <StudyFrame eyebrow={eyebrow} onClose={leave}>
        <LoadingView />
      </StudyFrame>
    );
  }

  if (session.error || !session.material || !session.sessionId) {
    return (
      <StudyFrame eyebrow={eyebrow} onClose={leave}>
        <View style={layout.centered}>
          <ErrorState error={session.error ?? "errors.GENERIC_FALLBACK"} onRetry={session.reload} />
        </View>
      </StudyFrame>
    );
  }

  const cards = (session.material.content as FlashcardsContent | undefined)?.cards ?? [];
  if (cards.length === 0) {
    return (
      <StudyFrame eyebrow={eyebrow} title={session.material.title} onClose={leave}>
        <EmptyState
          title={i18n.t("study.emptyFlashcards")}
          actionLabel={i18n.t("study.backToMaterial")}
          onAction={leave}
        />
      </StudyFrame>
    );
  }

  return (
    <FlashcardSession
      key={session.sessionId}
      material={session.material}
      sessionId={session.sessionId}
      onLeave={leave}
      onRestart={session.reload}
    />
  );
}

function FlashcardSession({
  material,
  sessionId,
  onLeave,
  onRestart,
}: {
  material: Material;
  sessionId: string;
  onLeave: () => void;
  onRestart: () => void;
}) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const cards = (material.content as FlashcardsContent).cards;
  const study = useFlashcardSession(sessionId, cards);
  const [confirmExit, setConfirmExit] = useState(false);
  const eyebrow = i18n.t("material.flashcardsTitle");

  const handleClose = () => {
    if (study.phase === "done" || study.answeredCount === 0) onLeave();
    else setConfirmExit(true);
  };

  if (study.phase === "done") {
    const tally = tallyRatings(Object.values(study.ratings));
    return (
      <StudyFrame eyebrow={eyebrow} title={material.title} onClose={onLeave}>
        <StudyCompleteView
          title={i18n.t("study.flashcardsDoneTitle")}
          summary={i18n.t("study.flashcardsDoneSummary", { count: study.answeredCount })}
          tiles={ratingTiles(theme, tally)}
          primaryAction={{ label: i18n.t("common.done"), onPress: onLeave, testID: "study-done" }}
          secondaryActions={[
            { label: i18n.t("study.studyAgain"), onPress: onRestart, testID: "study-again" },
            {
              label: i18n.t("study.reviewSession"),
              onPress: () => router.replace(`/study/result/${sessionId}`),
            },
          ]}
        />
      </StudyFrame>
    );
  }

  if (study.phase === "finishing" || study.phase === "finishFailed") {
    return (
      <StudyFrame eyebrow={eyebrow} title={material.title} onClose={onLeave}>
        <View style={styles.centered}>
          {study.phase === "finishing" ? (
            <LoadingView label={i18n.t("study.finishing")} />
          ) : (
            <ErrorState error={study.error} onRetry={study.retryFinish} />
          )}
        </View>
      </StudyFrame>
    );
  }

  const progressLabel = i18n.t("study.cardProgress", {
    current: study.index + 1,
    total: study.total,
  });

  return (
    <StudyFrame eyebrow={eyebrow} title={material.title} onClose={handleClose}>
      <StudyProgressBar completed={study.index} total={study.total} label={progressLabel} />

      <View style={styles.cardArea}>
        {study.card ? (
          <FlashCard card={study.card} sourceId={material.sourceId} style={styles.card} />
        ) : null}
      </View>

      <View style={styles.footer}>
        {study.error ? <ErrorState error={study.error} style={styles.inlineError} /> : null}
        <Text style={styles.prompt}>{i18n.t("study.ratingQuestion")}</Text>
        {study.submitting ? (
          <View style={styles.submitting}>
            <ActivityIndicator color={theme.colors.primary} />
          </View>
        ) : (
          <RatingButtons onRate={study.rate} disabled={study.submitting} />
        )}
      </View>

      <ConfirmDialog
        visible={confirmExit}
        title={i18n.t("study.exitTitle")}
        message={i18n.t("study.exitMessage")}
        confirmLabel={i18n.t("study.exitConfirm")}
        cancelLabel={i18n.t("study.keepStudying")}
        onConfirm={() => {
          setConfirmExit(false);
          onLeave();
        }}
        onCancel={() => setConfirmExit(false)}
      />
    </StudyFrame>
  );
}

const layout = StyleSheet.create({
  centered: {
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
});

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    centered: {
      flex: 1,
      justifyContent: "center",
      padding: 20,
    },
    cardArea: {
      flex: 1,
      paddingHorizontal: 20,
      paddingVertical: 8,
    },
    card: {
      flex: 1,
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      gap: 10,
    },
    inlineError: {
      padding: 12,
    },
    prompt: {
      fontSize: 13,
      fontWeight: "500",
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
    },
    submitting: {
      minHeight: 56,
      alignItems: "center",
      justifyContent: "center",
    },
  });
