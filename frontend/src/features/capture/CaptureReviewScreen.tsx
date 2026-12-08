import { createSource } from "@/api/endpoints/sources";
import { localizeError } from "@/api/errors";
import { PrimaryButton } from "@/components/ui/Buttons";
import { Text, TextInput } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { prepareImagesForUpload } from "@/lib/imageUtils";
import { generateUuid } from "@/lib/uuid";
import { createStyles } from "./CaptureReviewScreen.styles";
import { discardCapturedPhoto } from "./captureEvents";

import { useAppTheme as useTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  ScrollView,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function parsePhotos(param: string | undefined): string[] {
  if (!param) return [];
  try {
    const parsed: unknown = JSON.parse(param);
    return Array.isArray(parsed)
      ? parsed.filter((uri): uri is string => typeof uri === "string")
      : [];
  } catch {
    return [];
  }
}

export default function CaptureReviewScreen() {
  const { photos: photosParam } = useLocalSearchParams<{ photos?: string }>();
  const theme = useTheme();
  const styles = useThemedStyles(createStyles, theme);
  const [photos, setPhotos] = useState<string[]>(() => parsePhotos(photosParam));
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pageWidth, setPageWidth] = useState(0);
  const [title, setTitle] = useState("");
  const [languageHint, setLanguageHint] = useState<"th" | "en" | "">("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    setPhotos(parsePhotos(photosParam));
    setCurrentIndex(0);
  }, [photosParam]);

  const handleAddPage = useCallback(() => {
    router.back();
  }, []);

  // Drop the visible page (also from the camera screen's list) and go back to retake it.
  const handleRetake = useCallback(() => {
    const uri = photos[currentIndex];
    if (!uri) return;
    discardCapturedPhoto(uri);
    router.back();
  }, [photos, currentIndex]);

  const handlePageScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pageWidth <= 0) return;
      const index = Math.round(event.nativeEvent.contentOffset.x / pageWidth);
      setCurrentIndex(Math.min(Math.max(index, 0), photos.length - 1));
    },
    [pageWidth, photos.length],
  );

  const handleUpload = useCallback(async () => {
    if (photos.length === 0 || uploading) return;
    haptics.medium();
    setUploading(true);
    setUploadProgress(0);
    setError(null);

    try {
      const idempotencyKey = generateUuid();
      const preparedFiles = await prepareImagesForUpload(photos);

      const res = await createSource({
        files: preparedFiles,
        title: title.trim() || undefined,
        language: languageHint || undefined,
        idempotencyKey,
        onUploadProgress: (progressEvent) => {
          if (progressEvent.total) {
            setUploadProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
          }
        },
      });

      setUploadProgress(100);

      haptics.success();
      router.push(`/source/${res.source.id}`);
    } catch (err) {
      setUploading(false);
      setError(err);
      haptics.error();
    }
  }, [photos, title, languageHint, uploading]);

  const handleClose = useCallback(() => {
    if (photos.length > 0) {
      Alert.alert(
        i18n.t("common.cancel"),
        i18n.t("capture.reviewAction", { count: photos.length }),
        [
          { text: i18n.t("common.cancel"), style: "cancel" },
          { text: i18n.t("common.delete"), onPress: () => router.back(), style: "destructive" },
        ],
      );
    } else {
      router.back();
    }
  }, [photos.length]);

  const header = (
    <View style={styles.header}>
      <TouchableOpacity
        style={styles.closeButton}
        onPress={handleClose}
        accessibilityLabel={i18n.t("common.close")}
      >
        <Text style={[{ color: theme.colors.onSurfaceVariant, fontSize: 20 }]}>✕</Text>
      </TouchableOpacity>
      <Text style={[{ color: theme.colors.onSurface }, styles.headerTitle]}>
        {i18n.t("review.title")}
      </Text>
      <View style={{ width: 40 }} />
    </View>
  );

  if (photos.length === 0) {
    return (
      <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
        {header}
        <View
          style={{ flex: 1, justifyContent: "center", alignItems: "center", paddingHorizontal: 32 }}
        >
          <Text
            style={[{ fontSize: 18, color: theme.colors.onSurfaceVariant, textAlign: "center" }]}
          >
            {i18n.t("review.title")}
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[{ backgroundColor: theme.colors.background }, styles.container]}>
      {header}

      <View style={styles.content}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.photoPager}
          onLayout={(event) => setPageWidth(event.nativeEvent.layout.width)}
          onMomentumScrollEnd={handlePageScroll}
        >
          {photos.map((uri) => (
            <View key={uri} style={[styles.photoPage, pageWidth > 0 && { width: pageWidth }]}>
              <Image source={{ uri }} style={styles.photoImage} resizeMode="contain" />
            </View>
          ))}
        </ScrollView>

        <View style={styles.pageIndicator}>
          {photos.map((uri, index) => (
            <View
              key={`photo-${uri}`}
              style={[styles.pageDot, index === currentIndex && styles.pageDotActive]}
            />
          ))}
        </View>

        <View style={styles.bottomSection}>
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonSecondary]}
              onPress={handleRetake}
              activeOpacity={0.9}
              accessibilityLabel={i18n.t("review.retake")}
            >
              <Text style={[styles.actionButtonText, { color: theme.colors.error }]}>
                {i18n.t("review.retake")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.actionButton, styles.actionButtonSecondary]}
              onPress={handleAddPage}
              activeOpacity={0.9}
              accessibilityLabel={i18n.t("review.addPage")}
            >
              <Text style={[styles.actionButtonText, { color: theme.colors.primary }]}>
                {i18n.t("review.addPage")}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formSection}>
            <Text style={[{ color: theme.colors.onSurface }, styles.label]}>
              {i18n.t("review.sourceTitlePlaceholder")}
            </Text>
            <TextInput
              style={[{ color: theme.colors.onSurface }, styles.textInput]}
              placeholder={i18n.t("review.sourceTitlePlaceholder")}
              value={title}
              onChangeText={setTitle}
              placeholderTextColor={theme.colors.onSurfaceVariant}
              autoCapitalize="sentences"
              accessibilityLabel={i18n.t("review.sourceTitlePlaceholder")}
            />
          </View>

          <View style={styles.formSection}>
            <Text style={[{ color: theme.colors.onSurface }, styles.label]}>
              {i18n.t("review.langHint")}
            </Text>
            <View style={styles.langChips}>
              <TouchableOpacity
                style={[
                  styles.langChip,
                  languageHint === "th" ? styles.langChipActive : styles.langChipInactive,
                ]}
                onPress={() => setLanguageHint(languageHint === "th" ? "" : "th")}
              >
                <Text style={[{ color: theme.colors.onSurface }, styles.langChipText]}>🇹🇭</Text>
                <Text
                  style={[
                    { color: theme.colors.onSurface },
                    styles.langChipText,
                    {
                      color:
                        languageHint === "th"
                          ? theme.colors.surface
                          : theme.colors.onSurfaceVariant,
                    },
                  ]}
                >
                  Thai
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.langChip,
                  languageHint === "en" ? styles.langChipActive : styles.langChipInactive,
                ]}
                onPress={() => setLanguageHint(languageHint === "en" ? "" : "en")}
              >
                <Text style={[{ color: theme.colors.onSurface }, styles.langChipText]}>🇺🇸</Text>
                <Text
                  style={[
                    { color: theme.colors.onSurface },
                    styles.langChipText,
                    {
                      color:
                        languageHint === "en"
                          ? theme.colors.surface
                          : theme.colors.onSurfaceVariant,
                    },
                  ]}
                >
                  English
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {uploading && (
            <View style={styles.uploadProgressContainer}>
              <View style={styles.uploadProgressBar}>
                <View style={[styles.uploadProgressFill, { width: `${uploadProgress}%` }]} />
              </View>
              <Text style={[{ color: theme.colors.onSurface }, styles.uploadProgressText]}>
                {i18n.t("review.uploading")} {uploadProgress}%
              </Text>
            </View>
          )}

          <PrimaryButton
            label={uploading ? i18n.t("review.uploading") : i18n.t("review.submit")}
            style={{ ...styles.uploadButton, ...(uploading && styles.uploadButtonDisabled) }}
            onPress={handleUpload}
            disabled={uploading || photos.length === 0}
            loading={uploading}
            accessibilityLabel={i18n.t("review.submit")}
          />

          {error ? (
            <Text
              style={[
                { color: theme.colors.error, textAlign: "center", marginTop: 12, fontSize: 14 },
              ]}
            >
              {localizeError(error)}
            </Text>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}
