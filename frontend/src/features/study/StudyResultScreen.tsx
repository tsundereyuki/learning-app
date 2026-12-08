import { getMaterial } from "@/api/endpoints/materials";
import { getStudySession } from "@/api/endpoints/study";
import type { Material, StudySession, Verdict } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import { Text } from "@/components/ui/Typography";

import i18n from "@/i18n";
import { createStyles } from "./StudyResultScreen.styles";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type SessionAnswer = Awaited<ReturnType<typeof getStudySession>>["answers"][number];

const VERDICT_STYLES = {
  correct: "verdictCorrect",
  partially_correct: "verdictPartial",
  incorrect: "verdictIncorrect",
} as const satisfies Record<Verdict, string>;

export default function StudyResultScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { sessionId } = useLocalSearchParams<{ sessionId: string }>();
  const [session, setSession] = useState<StudySession | null>(null);
  const [material, setMaterial] = useState<Material | null>(null);
  const [answers, setAnswers] = useState<SessionAnswer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const fetchSession = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getStudySession(sessionId);
      setSession(res.session);
      setAnswers(res.answers);
      if (res.session.materialId) {
        const mat = await getMaterial(res.session.materialId);
        setMaterial(mat);
      }
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  const handleExit = useCallback(() => {
    router.replace("/");
  }, []);

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.loading")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleExit}
            accessibilityLabel={i18n.t("common.close")}
          >
            <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
          </TouchableOpacity>
          <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
            {i18n.t("history.title")}
          </Text>
          <View style={{ width: 40 }} />
        </View>
        <ErrorState error={error} onRetry={fetchSession} />
      </SafeAreaView>
    );
  }

  if (!session) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.closeButton}
            onPress={handleExit}
            accessibilityLabel={i18n.t("common.close")}
          >
            <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
          </TouchableOpacity>
          <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
            {i18n.t("history.title")}
          </Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <Text style={[{ color: theme.colors.onSurfaceVariant }]}>{i18n.t("common.error")}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const score = session.score ?? 0;
  const total = session.itemsTotal;
  const answered = session.itemsAnswered;
  const correctCount = answers.filter((a) => a.verdict === "correct").length;
  const partialCount = answers.filter((a) => a.verdict === "partially_correct").length;
  const incorrectCount = answers.filter((a) => a.verdict === "incorrect").length;

  let scoreCardBg = theme.colors.primary;
  if (score >= 80) scoreCardBg = theme.colors.success;
  else if (score >= 60) scoreCardBg = theme.colors.warning;
  else scoreCardBg = theme.colors.error;

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.closeButton}
          onPress={handleExit}
          accessibilityLabel={i18n.t("common.close")}
        >
          <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
          {material?.title || i18n.t("history.title")}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView>
        {material?.generatedBy?.mode === "fixture" && (
          <Banner
            message={i18n.t("home.fixtureBanner")}
            variant="fixture"
            style={{ marginHorizontal: 20, marginTop: 16 }}
          />
        )}

        {/* Score Card */}
        <View style={[styles.scoreCard, { backgroundColor: scoreCardBg }]}>
          <View style={[styles.scoreCircle, { shadowColor: scoreCardBg }]}>
            <Text style={[styles.scoreNumber, { color: theme.colors.onPrimary }]}>{score}%</Text>
          </View>
          <Text style={[styles.scoreLabel, { color: theme.colors.onPrimary }]}>
            {i18n.t("study.scoreLabel", { score })}
          </Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.onPrimary }]}>
                {correctCount}
              </Text>
              <Text style={[styles.statLabel, { color: "rgba(255,255,255,0.8)" }]}>
                {i18n.t("enums.verdicts.correct")}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.onPrimary }]}>
                {partialCount}
              </Text>
              <Text style={[styles.statLabel, { color: "rgba(255,255,255,0.8)" }]}>
                {i18n.t("enums.verdicts.partially_correct")}
              </Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.colors.onPrimary }]}>
                {incorrectCount}
              </Text>
              <Text style={[styles.statLabel, { color: "rgba(255,255,255,0.8)" }]}>
                {i18n.t("enums.verdicts.incorrect")}
              </Text>
            </View>
          </View>
        </View>

        {/* Review Items */}
        <Text style={[{ color: theme.colors.onSurface }, styles.sectionTitle]}>
          {i18n.t("history.sessionsTitle")}
        </Text>
        {answers.map((item) => {
          const verdict = item.verdict;
          return (
            <View
              key={item.itemId}
              style={[
                styles.itemCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.outlineVariant,
                  marginBottom: 8,
                },
              ]}
            >
              <View style={styles.itemHeader}>
                {verdict && (
                  <View style={[styles.verdictBadge, styles[VERDICT_STYLES[verdict]]]}>
                    <Text style={{ color: theme.colors.onSurface }}>
                      {i18n.t(`enums.verdicts.${verdict}`)}
                    </Text>
                  </View>
                )}
              </View>
              {material?.type === "flashcards" && item.rating && (
                <View style={styles.itemContent}>
                  <View style={styles.answerRow}>
                    <Text style={[{ color: theme.colors.onSurface }, styles.answerLabel]}>
                      {i18n.t("study.hint")}:{" "}
                    </Text>
                    <Text style={[{ color: theme.colors.onSurface }, styles.answerText]}>
                      {i18n.t(`enums.cardRatings.${item.rating}`)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          );
        })}
        <View style={{ height: 100 }} />

        {/* Actions */}
        <View style={styles.actionRow}>
          <SecondaryButton
            label={i18n.t("study.reviewMissed")}
            onPress={() => {
              /* TODO: filter missed items */
            }}
            style={styles.actionButton}
          />
          <PrimaryButton
            label={i18n.t("study.returnHome")}
            onPress={handleExit}
            style={styles.actionButton}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
