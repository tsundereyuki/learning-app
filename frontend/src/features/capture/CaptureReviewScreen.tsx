import { EmptyState } from "@/components/ui/EmptyState";
import {
  type LanguageHint,
  SourceDetailsForm,
} from "@/features/sources/components/SourceDetailsForm";
import { TopBar } from "@/features/sources/components/TopBar";
import { UploadFooter } from "@/features/sources/components/UploadFooter";
import { useSourceUpload } from "@/features/sources/hooks/useSourceUpload";
import { useUploadLimits } from "@/features/sources/hooks/useUploadLimits";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { discardCapturedPhoto, finishCaptureSession } from "./captureEvents";
import { ReviewPageActions } from "./components/ReviewPageActions";
import { ReviewPhotoPager } from "./components/ReviewPhotoPager";

export function parsePhotos(param: string | string[] | undefined): string[] {
  const raw = Array.isArray(param) ? param[0] : param;
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((uri): uri is string => typeof uri === "string" && uri.length > 0)
      : [];
  } catch {
    return [];
  }
}

export default function CaptureReviewScreen() {
  const { photos: photosParam } = useLocalSearchParams<{ photos?: string }>();
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { maxImages, maxImageBytes } = useUploadLimits();
  const { upload, cancel, phase, busy, error } = useSourceUpload();
  const [photos, setPhotos] = useState<string[]>(() => parsePhotos(photosParam));
  const [index, setIndex] = useState(0);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageHint>(null);

  useEffect(() => {
    setPhotos(parsePhotos(photosParam));
    setIndex(0);
  }, [photosParam]);

  // Keep the index valid after a page is removed.
  useEffect(() => {
    if (index > 0 && index >= photos.length) setIndex(photos.length - 1);
  }, [index, photos.length]);

  const backToCamera = useCallback(() => router.back(), []);

  const handleRetake = useCallback(() => {
    const uri = photos[index];
    if (!uri) return;
    discardCapturedPhoto(uri);
    router.back();
  }, [photos, index]);

  const handleRemove = useCallback(() => {
    const uri = photos[index];
    if (!uri) return;
    discardCapturedPhoto(uri);
    const remaining = photos.filter((photo) => photo !== uri);
    if (remaining.length === 0) {
      router.back();
      return;
    }
    setPhotos(remaining);
  }, [photos, index]);

  const handleSubmit = useCallback(async () => {
    const created = await upload(
      { type: "images", uris: photos, maxImageBytes },
      { title, language: language ?? undefined },
    );
    if (created) finishCaptureSession();
  }, [upload, photos, maxImageBytes, title, language]);

  const handleBack = useCallback(() => {
    if (!busy) {
      backToCamera();
      return;
    }
    Alert.alert(i18n.t("review.cancelUploadTitle"), i18n.t("review.cancelUploadDesc"), [
      { text: i18n.t("review.keepUploading"), style: "cancel" },
      {
        text: i18n.t("review.stopUpload"),
        style: "destructive",
        onPress: () => {
          cancel();
          backToCamera();
        },
      },
    ]);
  }, [busy, cancel, backToCamera]);

  const topBar = (
    <TopBar
      title={i18n.t("review.title")}
      subtitle={
        photos.length > 0 ? i18n.t("capture.pageCount", { count: photos.length }) : undefined
      }
      leading={{
        icon: "arrow-left",
        accessibilityLabel: i18n.t("review.backToCamera"),
        onPress: handleBack,
      }}
      bordered
    />
  );

  if (photos.length === 0) {
    return (
      <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
        {topBar}
        <View style={styles.centered}>
          <EmptyState
            icon={
              <MaterialCommunityIcons
                name="image-off-outline"
                size={tokens.iconSize["2xl"]}
                color={theme.colors.outline}
              />
            }
            title={i18n.t("review.emptyTitle")}
            description={i18n.t("review.emptyDesc")}
            actionLabel={i18n.t("review.backToCamera")}
            onAction={backToCamera}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      {topBar}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <ReviewPhotoPager photos={photos} index={index} onIndexChange={setIndex} />
          <ReviewPageActions
            disabled={busy}
            canAddPage={photos.length < maxImages}
            onRetake={handleRetake}
            onRemove={handleRemove}
            onAddPage={backToCamera}
          />
          <SourceDetailsForm
            title={title}
            onTitleChange={setTitle}
            language={language}
            onLanguageChange={setLanguage}
            disabled={busy}
          />
        </ScrollView>
        <UploadFooter
          phase={phase}
          error={error}
          disabled={photos.length === 0}
          hint={i18n.t("review.submitHint")}
          onSubmit={() => void handleSubmit()}
          onCancel={cancel}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    flex: {
      flex: 1,
    },
    centered: {
      flex: 1,
      justifyContent: "center",
    },
    content: {
      gap: tokens.spacing.xl,
      padding: tokens.layout.screenPadding,
      width: "100%",
      maxWidth: tokens.layout.maxContentWidth,
      alignSelf: "center",
    },
  });
