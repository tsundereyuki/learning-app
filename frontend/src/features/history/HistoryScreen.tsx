import { localizeError } from "@/api/errors";
import type { StudySession } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  IconTile,
  LoadMoreButton,
  ScreenHeader,
  SectionHeader,
  SkeletonList,
} from "@/features/library/components/ListPrimitives";
import i18n from "@/i18n";
import { getJobTarget } from "@/lib/jobNavigation";
import { listPerformance } from "@/lib/listPerformance";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { JobRow } from "./components/JobRow";
import { SessionRow } from "./components/SessionRow";
import { useHistory } from "./useHistory";

/** Completed sessions open their result; unfinished ones go back to the material. */
function openSession(session: StudySession) {
  if (session.status === "completed") {
    router.push(`/study/result/${session.id}`);
  } else {
    router.push(`/material/${session.materialId}`);
  }
}

export default function HistoryScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { sessions, jobs, jobsError, refreshing, onRefresh, retry, retryingIds } = useHistory();

  if (!isAuthenticated) return null;

  const isInitialLoad = !sessions.loaded && sessions.items.length === 0;
  const sessionsError = sessions.error;
  const blockingError = sessionsError && sessions.items.length === 0 ? sessionsError : null;
  const inlineError = (blockingError ? null : sessionsError) ?? jobsError;

  const header = (
    <View>
      <ScreenHeader title={i18n.t("history.title")} />
      {inlineError ? (
        <Banner variant="error" message={localizeError(inlineError)} style={styles.banner} />
      ) : null}
      {jobs.length > 0 ? (
        <View style={styles.jobs}>
          <SectionHeader title={i18n.t("history.activeAndFailedJobs")} />
          {jobs.map((job) => (
            <JobRow
              key={job.id}
              job={job}
              onPress={() => router.push(getJobTarget(job))}
              onRetry={() => void retry(job)}
              retrying={retryingIds.has(job.id)}
            />
          ))}
        </View>
      ) : null}
      <SectionHeader title={i18n.t("history.sessionsTitle")} />
    </View>
  );

  const empty = isInitialLoad ? (
    <SkeletonList count={4} />
  ) : blockingError ? (
    <ErrorState error={blockingError} onRetry={() => void onRefresh()} />
  ) : (
    <EmptyState
      icon={<IconTile icon="chart-timeline-variant" tone="primary" size={64} />}
      title={i18n.t("history.emptyTitle")}
      description={i18n.t("history.emptyDesc")}
      actionLabel={i18n.t("navigation.library")}
      onAction={() => router.push("/library")}
    />
  );

  return (
    <FlatList
      {...listPerformance}
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      data={sessions.items}
      keyExtractor={(session) => session.id}
      renderItem={({ item }) => <SessionRow session={item} onPress={() => openSession(item)} />}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={
        sessions.hasMore && sessions.items.length > 0 ? (
          <LoadMoreButton
            label={i18n.t("history.loadMore")}
            loading={sessions.loadingMore}
            onPress={() => void sessions.loadMore()}
          />
        ) : undefined
      }
      onEndReachedThreshold={0.4}
      onEndReached={() => {
        if (sessions.hasMore && !sessions.loading) void sessions.loadMore();
      }}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: insets.top + tokens.spacing.lg,
          paddingBottom: insets.bottom + tokens.spacing["3xl"],
        },
      ]}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: tokens.layout.screenPadding },
  banner: { marginBottom: tokens.spacing.md },
  jobs: { marginTop: -tokens.spacing.md },
});
