import { getHome } from "@/api/endpoints/home";
import { getStudySessions } from "@/api/endpoints/study";
import type { Job, StudySession } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Text } from "@/components/ui/Typography";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { sourceStatusColors } from "@/features/sources/sourceDisplay";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import { haptics } from "@/lib/haptics";
import { createStyles } from "./HistoryScreen.styles";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshControl, ScrollView, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const JOB_TYPE_ICONS: Record<string, string> = {
  source_processing: "📄",
  generate_summary: "📝",
  generate_flashcards: "🃏",
  generate_quiz: "❓",
};

const PAGE_SIZE = 20;

const SESSION_MODE_ICONS = {
  flashcards: "🃏",
  quiz: "❓",
};

export default function HistoryScreen() {
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [error, setError] = useState<unknown>(null);
  const sessionsCursor = useRef<string | undefined>(undefined);
  const [hasMoreSessions, setHasMoreSessions] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  // Bumped by every refresh so a late "load more" page cannot be appended to a newer list.
  const generationRef = useRef(0);
  const loadingMoreRef = useRef(false);

  const refresh = useCallback(async () => {
    const generation = ++generationRef.current;
    try {
      const [sessionsRes, homeRes] = await Promise.all([
        getStudySessions({ limit: PAGE_SIZE }),
        getHome(),
      ]);
      if (generation !== generationRef.current) return;
      setSessions(sessionsRes.items);
      sessionsCursor.current = sessionsRes.nextCursor ?? undefined;
      setHasMoreSessions(Boolean(sessionsRes.nextCursor));
      setJobs(homeRes.activeJobs);
      setError(null);
    } catch (err) {
      if (generation === generationRef.current) setError(err);
    } finally {
      if (generation === generationRef.current) setRefreshing(false);
    }
  }, []);

  const loadMoreSessions = useCallback(async () => {
    if (loadingMoreRef.current || !sessionsCursor.current) return;
    const generation = generationRef.current;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const res = await getStudySessions({ limit: PAGE_SIZE, cursor: sessionsCursor.current });
      if (generation !== generationRef.current) return;
      setSessions((prev) => [...prev, ...res.items]);
      sessionsCursor.current = res.nextCursor ?? undefined;
      setHasMoreSessions(Boolean(res.nextCursor));
    } catch (err) {
      if (generation === generationRef.current) setError(err);
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, []);

  const onRefresh = useCallback(() => {
    haptics.light();
    setRefreshing(true);
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const getStatusColors = (status: string) => {
    const colors = sourceStatusColors(theme, status);
    return { backgroundColor: colors.bg, color: colors.text };
  };

  if (!isAuthenticated) return null;

  const activeAndFailedJobs = jobs.filter(
    (j) => j.status === "running" || j.status === "queued" || j.status === "failed",
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: theme.colors.onSurface }]}>
          {i18n.t("navigation.history")}
        </Text>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={styles.scrollContent}
      >
        {activeAndFailedJobs.length > 0 && (
          <>
            <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
              {i18n.t("history.activeAndFailedJobs")}
            </Text>
            {activeAndFailedJobs.map((job) => (
              <View
                key={job.id}
                style={[
                  styles.jobCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.outlineVariant,
                  },
                ]}
              >
                <View style={styles.jobHeader}>
                  <View
                    style={[styles.jobIcon, { backgroundColor: theme.colors.primaryContainer }]}
                  >
                    <Text style={[{ color: theme.colors.onSurface }, { fontSize: 20 }]}>
                      {JOB_TYPE_ICONS[job.type] || "⚙️"}
                    </Text>
                  </View>
                  <View style={styles.jobInfo}>
                    <Text style={[styles.jobTitle, { color: theme.colors.onSurface }]}>
                      {i18n.t(`enums.jobTypes.${job.type}`)}
                    </Text>
                    <View style={styles.jobMeta}>
                      <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                        {job.stage ? i18n.t(`enums.stages.${job.stage}`) : ""}
                      </Text>
                      <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                        {formatDate(job.createdAt, i18n.language as "th" | "en")}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.jobStatusBadge, getStatusColors(job.status)]}>
                    <Text style={{ color: theme.colors.onSurface }}>
                      {i18n.t(`enums.jobStatuses.${job.status}`)}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </>
        )}

        <Text style={[styles.sectionTitle, { color: theme.colors.onSurface }]}>
          {i18n.t("history.sessionsTitle")}
        </Text>
        {sessions.length > 0 ? (
          sessions.map((session) => (
            <View
              key={session.id}
              style={[
                styles.sessionCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant },
              ]}
            >
              <View style={styles.sessionHeader}>
                <View
                  style={[styles.sessionIcon, { backgroundColor: theme.colors.secondaryContainer }]}
                >
                  <Text style={[{ color: theme.colors.onSurface }, { fontSize: 20 }]}>
                    {SESSION_MODE_ICONS[session.mode]}
                  </Text>
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={[styles.sessionTitle, { color: theme.colors.onSurface }]}>
                    {i18n.t(`enums.materialTypes.${session.mode}`)}
                  </Text>
                  <View style={styles.sessionMeta}>
                    <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                      {formatDate(session.startedAt, i18n.language as "th" | "en")}
                    </Text>
                    <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                      {session.itemsAnswered}/{session.itemsTotal} {i18n.t("common.pages")}
                    </Text>
                    {session.status === "completed" && (
                      <Text style={[{ color: theme.colors.onSurfaceVariant }]}>
                        {i18n.t("history.completed")}
                      </Text>
                    )}
                  </View>
                </View>
                {session.score !== null && session.score !== undefined && (
                  <Text style={[styles.sessionScore, { color: theme.colors.primary }]}>
                    {i18n.t("history.scoreText", { score: session.score })}
                  </Text>
                )}
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => router.push(`/study/result/${session.id}`)}
                  activeOpacity={0.9}
                >
                  <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
                    {i18n.t("common.viewAll")}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <EmptyState
            style={styles.emptyState}
            icon="📊"
            title={i18n.t("history.emptyHistory")}
            description={i18n.t("history.emptyHistory")}
          />
        )}

        {hasMoreSessions && (
          <TouchableOpacity
            style={{ padding: 16, alignItems: "center" }}
            onPress={() => void loadMoreSessions()}
            disabled={refreshing || loadingMore}
          >
            <Text style={[{ color: theme.colors.primary, fontWeight: "600" }]}>
              {i18n.t("common.viewAll")}
            </Text>
          </TouchableOpacity>
        )}

        {error ? <ErrorState error={error} onRetry={() => void refresh()} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}
