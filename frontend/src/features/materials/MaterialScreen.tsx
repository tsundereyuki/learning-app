import { localizeError } from "@/api/errors";
import type { Material } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { Banner } from "@/components/ui/Banner";
import { IconButton, PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FlashcardsContentView } from "./components/FlashcardsContentView";
import { LoadingView } from "./components/LoadingView";
import { MaterialHero } from "./components/MaterialHero";
import { QuizContentView } from "./components/QuizContentView";
import { ScreenHeader } from "./components/ScreenHeader";
import { SummaryContentView } from "./components/SummaryContentView";
import {
  isFlashcardsContent,
  isQuizContent,
  isSummaryContent,
  materialItemCount,
} from "./materialDisplay";
import { goBackOr } from "./navigation";
import { useMaterial } from "./useMaterial";

export default function MaterialScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { isAuthenticated } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const state = useMaterial(id);
  const { material } = state;
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!isAuthenticated) return null;

  const close = () => goBackOr("/(tabs)/library");

  if (state.loading && !material) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        <ScreenHeader onClose={close} />
        <LoadingView />
      </SafeAreaView>
    );
  }

  if (!material) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        <ScreenHeader onClose={close} />
        <View style={styles.centered}>
          <ErrorState error={state.loadError ?? "errors.NOT_FOUND"} onRetry={state.retry} />
        </View>
      </SafeAreaView>
    );
  }

  const handleDelete = async () => {
    const deleted = await state.remove();
    setConfirmDelete(false);
    if (deleted) {
      haptics.success();
      close();
    } else {
      haptics.error();
    }
  };

  const headerActions = (
    <>
      <IconButton
        icon={
          <MaterialCommunityIcons
            name={material.isSaved ? "bookmark" : "bookmark-outline"}
            size={22}
            color={material.isSaved ? theme.colors.primary : theme.colors.onSurface}
          />
        }
        onPress={state.toggleSaved}
        disabled={state.saving}
        accessibilityLabel={
          material.isSaved ? i18n.t("material.unsaveA11y") : i18n.t("material.saveA11y")
        }
        testID="material-save-toggle"
      />
      <IconButton
        icon={
          <MaterialCommunityIcons name="trash-can-outline" size={22} color={theme.colors.error} />
        }
        onPress={() => setConfirmDelete(true)}
        disabled={state.deleting}
        accessibilityLabel={i18n.t("material.deleteTitle")}
        testID="material-delete"
      />
    </>
  );

  const hasItems = materialItemCount(material) > 0 || isSummaryWithText(material);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScreenHeader onClose={close} right={headerActions} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={state.refreshing}
            onRefresh={state.refresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        }
      >
        {material.generatedBy?.mode === "fixture" ? (
          <Banner message={i18n.t("material.fixtureWarning")} variant="fixture" />
        ) : null}

        <MaterialHero
          material={material}
          sourceTitle={state.sourceTitle}
          onOpenSource={
            material.sourceId ? () => router.push(`/source/${material.sourceId}`) : undefined
          }
        />

        {state.actionError ? (
          <Banner
            message={localizeError(state.actionError)}
            variant="error"
            style={styles.actionError}
          />
        ) : null}

        {hasItems ? (
          <MaterialContent material={material} />
        ) : (
          <EmptyState
            title={i18n.t("material.emptyTitle")}
            description={i18n.t("material.emptyDescription")}
            style={styles.empty}
          />
        )}
      </ScrollView>

      <MaterialActions material={material} hasItems={hasItems} styles={styles} />

      <ConfirmDialog
        visible={confirmDelete}
        title={i18n.t("material.deleteTitle")}
        message={i18n.t("material.deleteDesc")}
        confirmLabel={i18n.t("common.delete")}
        isDestructive
        onConfirm={handleDelete}
        onCancel={() => {
          if (!state.deleting) setConfirmDelete(false);
        }}
      />
    </SafeAreaView>
  );
}

function isSummaryWithText(material: Material): boolean {
  return (
    material.type === "summary" &&
    isSummaryContent(material.content) &&
    Boolean(material.content.overview || material.content.sections?.length)
  );
}

function MaterialContent({ material }: { material: Material }) {
  const { content, sourceId } = material;
  if (material.type === "summary" && isSummaryContent(content)) {
    return <SummaryContentView content={content} sourceId={sourceId} />;
  }
  if (material.type === "flashcards" && isFlashcardsContent(content)) {
    return <FlashcardsContentView content={content} sourceId={sourceId} />;
  }
  if (material.type === "quiz" && isQuizContent(content)) {
    return <QuizContentView content={content} sourceId={sourceId} />;
  }
  return null;
}

/** Sticky bottom bar with the main next step for the material type. */
function MaterialActions({
  material,
  hasItems,
  styles,
}: {
  material: Material;
  hasItems: boolean;
  styles: ReturnType<typeof createStyles>;
}) {
  const { colors } = useAppTheme();

  if (material.type === "flashcards" && hasItems) {
    return (
      <View style={styles.footer}>
        <PrimaryButton
          label={i18n.t("material.startStudy")}
          icon={<MaterialCommunityIcons name="play" size={20} color={colors.onPrimary} />}
          onPress={() => router.push(`/study/flashcards/${material.id}`)}
          testID="material-start-study"
        />
      </View>
    );
  }

  if (material.type === "quiz" && hasItems) {
    return (
      <View style={styles.footer}>
        <PrimaryButton
          label={i18n.t("material.startQuiz")}
          icon={<MaterialCommunityIcons name="play" size={20} color={colors.onPrimary} />}
          onPress={() => router.push(`/study/quiz/${material.id}`)}
          testID="material-start-quiz"
        />
      </View>
    );
  }

  if (material.type === "summary" && material.sourceId) {
    const sourceId = material.sourceId;
    return (
      <View style={[styles.footer, styles.footerRow]}>
        <SecondaryButton
          label={i18n.t("material.makeFlashcards")}
          accessibilityLabel={i18n.t("material.generateFlashcardsFromThis")}
          icon={<MaterialCommunityIcons name="cards-outline" size={18} color={colors.primary} />}
          onPress={() => router.push(`/source/${sourceId}/generate?type=flashcards`)}
          style={styles.footerButton}
        />
        <SecondaryButton
          label={i18n.t("material.makeQuiz")}
          accessibilityLabel={i18n.t("material.generateQuizFromThis")}
          icon={
            <MaterialCommunityIcons name="help-circle-outline" size={18} color={colors.primary} />
          }
          onPress={() => router.push(`/source/${sourceId}/generate?type=quiz`)}
          style={styles.footerButton}
        />
      </View>
    );
  }

  return null;
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    centered: {
      flex: 1,
      justifyContent: "center",
      padding: 20,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingBottom: 32,
    },
    actionError: {
      marginTop: 16,
    },
    empty: {
      marginTop: 32,
    },
    footer: {
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 8,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.background,
    },
    footerRow: {
      flexDirection: "row",
      gap: 12,
    },
    footerButton: {
      flex: 1,
      paddingHorizontal: 12,
    },
  });
