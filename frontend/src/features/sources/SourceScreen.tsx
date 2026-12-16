import { localizeError } from "@/api/errors";
import { useAuth } from "@/auth/AuthProvider";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { DeleteSourceDialog } from "./components/DeleteSourceDialog";
import { Notice } from "./components/Notice";
import { SourceHero } from "./components/SourceHero";
import { SourcePreview } from "./components/SourcePreview";
import {
  ExtractionSection,
  FailedSection,
  ProcessingSection,
} from "./components/SourceStatusSection";
import { StudyActions } from "./components/StudyActions";
import { TopBar } from "./components/TopBar";
import { useSourceDetail } from "./hooks/useSourceDetail";
import { useMeta } from "./hooks/useUploadLimits";
import { isSourceUsable } from "./sourceDisplay";

function goBack() {
  if (router.canGoBack?.() === false) router.replace("/(tabs)/home");
  else router.back();
}

export default function SourceScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const detail = useSourceDetail(id, isAuthenticated);
  const { data: meta } = useMeta();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [pulling, setPulling] = useState(false);

  const { source, refetch, remove } = detail;

  const onRefresh = useCallback(async () => {
    haptics.light();
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [refetch]);

  const handleDelete = useCallback(
    async (keepMaterials: boolean) => {
      const deleted = await remove(keepMaterials);
      setConfirmingDelete(false);
      if (deleted) goBack();
    },
    [remove],
  );

  if (!isAuthenticated) return null;

  const topBar = (
    <TopBar
      title={i18n.t("source.previewTitle")}
      leading={{ icon: "arrow-left", accessibilityLabel: i18n.t("source.goBack"), onPress: goBack }}
      trailing={
        source
          ? {
              icon: "trash-can-outline",
              accessibilityLabel: i18n.t("source.deleteAction"),
              onPress: () => setConfirmingDelete(true),
              disabled: detail.deleting,
            }
          : undefined
      }
    />
  );

  if (!source) {
    return (
      <SafeAreaView style={styles.screen} edges={["top"]}>
        {topBar}
        {detail.isPending && !detail.loadError ? (
          <View style={styles.centered} accessibilityLabel={i18n.t("common.loading")}>
            <ActivityIndicator color={theme.colors.primary} size="large" />
          </View>
        ) : (
          <View style={styles.centered}>
            <ErrorState
              error={detail.loadError ?? "errors.NOT_FOUND"}
              onRetry={() => void refetch()}
              style={styles.errorState}
            />
          </View>
        )}
      </SafeAreaView>
    );
  }

  const usable = isSourceUsable(source.status);
  const showFixtureNotice = usable && meta?.ai?.extraction === "fixture";

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      {topBar}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={pulling}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        <SourceHero source={source} />

        {detail.actionError ? (
          <Notice tone="error" message={localizeError(detail.actionError)} />
        ) : null}

        {showFixtureNotice ? <Notice tone="info" message={i18n.t("source.fixtureNotice")} /> : null}

        {detail.processing ? <ProcessingSection source={source} job={detail.job} /> : null}

        {source.status === "failed" ? (
          <FailedSection source={source} retrying={detail.retrying} onRetry={detail.retry} />
        ) : null}

        {usable ? (
          <>
            <ExtractionSection source={source} />
            <StudyActions sourceId={source.id} />
            <SourcePreview source={source} />
          </>
        ) : null}
      </ScrollView>

      <DeleteSourceDialog
        visible={confirmingDelete}
        deleting={detail.deleting}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={handleDelete}
      />
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    content: {
      gap: tokens.spacing.lg,
      paddingHorizontal: tokens.layout.screenPadding,
      paddingTop: tokens.spacing.sm,
      paddingBottom: tokens.spacing["4xl"],
      width: "100%",
      maxWidth: tokens.layout.maxContentWidth,
      alignSelf: "center",
    },
    centered: {
      flex: 1,
      justifyContent: "center",
      padding: tokens.layout.screenPadding,
    },
    errorState: {
      alignSelf: "stretch",
    },
  });
