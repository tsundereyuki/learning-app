import { localizeError } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  IconTile,
  SectionHeader,
  SkeletonList,
} from "@/features/library/components/ListPrimitives";
import { MaterialRow } from "@/features/library/components/MaterialRow";
import { SourceRow } from "@/features/library/components/SourceRow";
import i18n from "@/i18n";
import { getJobTarget } from "@/lib/jobNavigation";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActiveJobCard } from "./components/ActiveJobCard";
import { HomeGreeting } from "./components/HomeGreeting";
import { QuickActions } from "./components/QuickActions";
import { StatsRow } from "./components/StatsRow";
import { useHomeData } from "./useHomeData";

/** How many recent sources / materials the dashboard previews. */
const RECENT_LIMIT = 3;

export default function HomeScreen() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();
  const { user, hasConsent, isAuthenticated } = useAuth();
  const { data, error, loading, refreshing, refresh, retry } = useHomeData();

  if (!isAuthenticated) return null; // index.tsx redirects to sign-in.

  const recentSources = data?.recentSources.slice(0, RECENT_LIMIT) ?? [];
  const recentMaterials = data?.recentMaterials.slice(0, RECENT_LIMIT) ?? [];
  const activeJobs = data?.activeJobs ?? [];
  const isEmpty =
    data !== null &&
    recentSources.length === 0 &&
    recentMaterials.length === 0 &&
    activeJobs.length === 0;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: theme.colors.background }]}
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
          onRefresh={refresh}
          tintColor={theme.colors.primary}
          colors={[theme.colors.primary]}
        />
      }
    >
      <HomeGreeting displayName={user?.displayName} />

      {!hasConsent ? (
        <Banner message={i18n.t("home.noConsentBanner")} variant="warning" style={styles.banner} />
      ) : null}

      <QuickActions />

      {data ? <StatsRow stats={data.stats} /> : null}

      {error && data ? (
        <Banner variant="error" message={localizeError(error)} style={styles.inlineError} />
      ) : null}

      {loading && !data ? (
        <View style={styles.loading}>
          <SkeletonList count={3} />
        </View>
      ) : null}

      {error && !data && !loading ? <ErrorState error={error} onRetry={retry} /> : null}

      {activeJobs.length > 0 ? (
        <View>
          <SectionHeader title={i18n.t("home.activeJobs")} />
          {activeJobs.map((job) => (
            <ActiveJobCard key={job.id} job={job} onPress={() => router.push(getJobTarget(job))} />
          ))}
        </View>
      ) : null}

      {recentMaterials.length > 0 ? (
        <View>
          <SectionHeader
            title={i18n.t("home.recentMaterials")}
            actionLabel={i18n.t("common.viewAll")}
            actionAccessibilityLabel={i18n.t("home.seeAllMaterials")}
            onAction={() => router.push("/library")}
          />
          {recentMaterials.map((material) => (
            <MaterialRow
              key={material.id}
              material={material}
              onPress={() => router.push(`/material/${material.id}`)}
            />
          ))}
        </View>
      ) : null}

      {recentSources.length > 0 ? (
        <View>
          <SectionHeader
            title={i18n.t("home.recentSources")}
            actionLabel={i18n.t("common.viewAll")}
            actionAccessibilityLabel={i18n.t("home.seeAllSources")}
            onAction={() => router.push("/library")}
          />
          {recentSources.map((source) => (
            <SourceRow
              key={source.id}
              source={source}
              onPress={() => router.push(`/source/${source.id}`)}
            />
          ))}
        </View>
      ) : null}

      {isEmpty ? (
        <EmptyState
          style={styles.empty}
          icon={<IconTile icon="notebook-edit-outline" tone="primary" size={64} />}
          title={i18n.t("home.emptyTitle")}
          description={i18n.t("home.emptyDesc")}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: tokens.layout.screenPadding },
  banner: { marginBottom: tokens.spacing.lg },
  inlineError: { marginTop: tokens.spacing.lg },
  loading: { marginTop: tokens.spacing["2xl"] },
  empty: { marginTop: tokens.spacing.xl },
});
