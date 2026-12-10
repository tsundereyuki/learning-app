import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ImportOptionCard } from "./components/ImportOptionCard";
import { Notice } from "./components/Notice";
import { SelectedDocumentRow } from "./components/SelectedDocumentRow";
import { SelectedPhotosGrid } from "./components/SelectedPhotosGrid";
import { type LanguageHint, SourceDetailsForm } from "./components/SourceDetailsForm";
import { TopBar } from "./components/TopBar";
import { UploadFooter } from "./components/UploadFooter";
import { documentToUploadFile, useImportSelection } from "./hooks/useImportSelection";
import { useSourceUpload } from "./hooks/useSourceUpload";
import { bytesToMb, useUploadLimits } from "./hooks/useUploadLimits";

export default function ImportScreen() {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const limits = useUploadLimits();
  const selection = useImportSelection(limits);
  const { upload, cancel, phase, busy, error } = useSourceUpload();
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<LanguageHint>(null);

  const { images, document, hasSelection } = selection;

  const handleSubmit = useCallback(() => {
    const options = { title, language: language ?? undefined };
    if (images.length > 0) {
      void upload({ type: "images", uris: images, maxImageBytes: limits.maxImageBytes }, options);
    } else if (document) {
      void upload({ type: "document", file: documentToUploadFile(document) }, options);
    }
  }, [images, document, title, language, upload, limits.maxImageBytes]);

  const handleClose = useCallback(() => {
    if (!hasSelection && !busy) {
      router.back();
      return;
    }
    Alert.alert(i18n.t("import.discardTitle"), i18n.t("import.discardConfirm"), [
      { text: i18n.t("import.keepEditing"), style: "cancel" },
      {
        text: i18n.t("import.discard"),
        style: "destructive",
        onPress: () => {
          cancel();
          router.back();
        },
      },
    ]);
  }, [hasSelection, busy, cancel]);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <TopBar
        title={i18n.t("import.title")}
        leading={{
          icon: "close",
          accessibilityLabel: i18n.t("common.close"),
          onPress: handleClose,
        }}
        bordered
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.intro}>{i18n.t("import.subtitle")}</Text>

          <View style={styles.options}>
            <ImportOptionCard
              icon="image-multiple-outline"
              title={i18n.t("import.galleryTitle")}
              description={i18n.t("import.galleryDesc", { max: limits.maxImages })}
              onPress={selection.pickImages}
              disabled={busy || document !== null || selection.remainingImages === 0}
            />
            <ImportOptionCard
              icon="file-document-outline"
              title={i18n.t("import.documentTitle")}
              description={i18n.t("import.documentDesc", {
                maxMb: bytesToMb(limits.maxDocumentBytes),
              })}
              onPress={selection.pickDocument}
              disabled={busy || images.length > 0 || document !== null}
            />
          </View>

          {selection.problem ? <Notice tone="warning" message={selection.problem} /> : null}

          {images.length > 0 ? (
            <SelectedPhotosGrid
              uris={images}
              max={limits.maxImages}
              onRemove={selection.removeImage}
              onAdd={selection.pickImages}
              disabled={busy}
            />
          ) : null}

          {document ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{i18n.t("import.selectedDocument")}</Text>
              <SelectedDocumentRow
                document={document}
                onRemove={selection.removeDocument}
                disabled={busy}
              />
            </View>
          ) : null}

          {hasSelection ? (
            <SourceDetailsForm
              title={title}
              onTitleChange={setTitle}
              language={language}
              onLanguageChange={setLanguage}
              disabled={busy}
            />
          ) : (
            <View style={styles.emptyHint}>
              <Text style={styles.emptyHintText}>{i18n.t("import.emptyHint")}</Text>
            </View>
          )}
        </ScrollView>

        <UploadFooter
          phase={phase}
          error={error}
          disabled={!hasSelection}
          onSubmit={handleSubmit}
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
    content: {
      padding: tokens.layout.screenPadding,
      gap: tokens.spacing["2xl"],
      width: "100%",
      maxWidth: tokens.layout.maxContentWidth,
      alignSelf: "center",
    },
    intro: {
      ...tokens.typography.body,
      color: theme.colors.onSurfaceVariant,
    },
    options: {
      gap: tokens.spacing.md,
    },
    section: {
      gap: tokens.spacing.md,
    },
    sectionTitle: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
    },
    emptyHint: {
      paddingVertical: tokens.spacing.lg,
    },
    emptyHintText: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
      textAlign: "center",
    },
  });
