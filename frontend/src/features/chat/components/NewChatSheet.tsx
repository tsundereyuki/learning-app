import { localizeError } from "@/api/errors";
import type { Source } from "@/api/types";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { type IconName, formatShortDate, sourceKindIconName } from "../chatDisplay";

interface OptionProps {
  icon: IconName;
  title: string;
  description: string;
  disabled: boolean;
  busy: boolean;
  tone: "primary" | "tertiary";
  onPress: () => void;
}

function Option({ icon, title, description, disabled, busy, tone, onPress }: OptionProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const primary = tone === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}
    >
      <View
        style={[
          styles.optionIcon,
          {
            backgroundColor: primary
              ? theme.colors.primaryContainer
              : theme.colors.tertiaryContainer,
          },
        ]}
      >
        <MaterialCommunityIcons
          name={icon}
          size={20}
          color={primary ? theme.colors.onPrimaryContainer : theme.colors.onTertiaryContainer}
        />
      </View>
      <View style={styles.optionBody}>
        <Text numberOfLines={2} style={styles.optionTitle}>
          {title}
        </Text>
        <Text numberOfLines={1} style={styles.optionDescription}>
          {description}
        </Text>
      </View>
      {busy ? (
        <ActivityIndicator size="small" color={theme.colors.primary} />
      ) : (
        <MaterialCommunityIcons
          name="chevron-right"
          size={20}
          color={theme.colors.onSurfaceVariant}
        />
      )}
    </Pressable>
  );
}

interface NewChatSheetProps {
  visible: boolean;
  sources: Source[];
  sourcesLoading: boolean;
  /** Id of the option being created: a source id, "general", or null. */
  creatingKey: string | null;
  createError: unknown;
  onSelect: (sourceId?: string) => void;
  onClose: () => void;
}

/** Bottom sheet for starting a general chat or a chat about one document. */
export function NewChatSheet({
  visible,
  sources,
  sourcesLoading,
  creatingKey,
  createError,
  onSelect,
  onClose,
}: NewChatSheetProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const insets = useSafeAreaInsets();
  const creating = creatingKey !== null;
  const close = () => {
    if (!creating) onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <View style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel={i18n.t("common.close")}
        />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text accessibilityRole="header" style={styles.title}>
              {i18n.t("chat.newChat")}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={i18n.t("common.close")}
              disabled={creating}
              hitSlop={8}
              onPress={close}
              style={({ pressed }) => [styles.closeButton, pressed && styles.optionPressed]}
            >
              <MaterialCommunityIcons
                name="close"
                size={22}
                color={theme.colors.onSurfaceVariant}
              />
            </Pressable>
          </View>

          {createError ? (
            <View style={styles.error} accessibilityRole="alert">
              <MaterialCommunityIcons
                name="alert-circle-outline"
                size={16}
                color={theme.colors.onErrorContainer}
              />
              <Text style={styles.errorText}>{localizeError(createError)}</Text>
            </View>
          ) : null}

          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
            <Option
              icon="message-text-outline"
              title={i18n.t("chat.generalChat")}
              description={i18n.t("chat.generalDescription")}
              tone="primary"
              disabled={creating}
              busy={creatingKey === "general"}
              onPress={() => onSelect()}
            />

            <Text style={styles.sectionLabel}>{i18n.t("chat.selectSourcePrompt")}</Text>

            {sources.map((source) => (
              <Option
                key={source.id}
                icon={sourceKindIconName(source.kind)}
                title={source.title}
                description={[
                  i18n.t("source.pagesCount", { count: source.pageCount ?? 0 }),
                  formatShortDate(source.createdAt),
                ]
                  .filter(Boolean)
                  .join("  ·  ")}
                tone="tertiary"
                disabled={creating}
                busy={creatingKey === source.id}
                onPress={() => onSelect(source.id)}
              />
            ))}

            {sources.length === 0 ? (
              sourcesLoading ? (
                <View style={styles.sourcesState}>
                  <ActivityIndicator size="small" color={theme.colors.onSurfaceVariant} />
                </View>
              ) : (
                <View style={styles.sourcesState}>
                  <MaterialCommunityIcons
                    name="file-hidden"
                    size={24}
                    color={theme.colors.onSurfaceVariant}
                  />
                  <Text style={styles.sourcesEmptyText}>{i18n.t("chat.noSourcesReady")}</Text>
                </View>
              )
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      justifyContent: "flex-end",
      backgroundColor: "rgba(0, 0, 0, 0.4)",
    },
    sheet: {
      maxHeight: "85%",
      paddingTop: 8,
      borderTopLeftRadius: tokens.radii["3xl"],
      borderTopRightRadius: tokens.radii["3xl"],
      backgroundColor: theme.colors.surface,
    },
    handle: {
      alignSelf: "center",
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.outlineVariant,
      marginBottom: 8,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: 20,
      paddingRight: 12,
      paddingBottom: 8,
    },
    title: {
      fontSize: 18,
      lineHeight: 26,
      fontWeight: "700",
      color: theme.colors.onSurface,
    },
    closeButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      alignItems: "center",
      justifyContent: "center",
    },
    error: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 8,
      marginHorizontal: 20,
      marginBottom: 8,
      padding: 12,
      borderRadius: tokens.radii.md,
      backgroundColor: theme.colors.errorContainer,
    },
    errorText: {
      flex: 1,
      fontSize: 13,
      lineHeight: 20,
      color: theme.colors.onErrorContainer,
    },
    scroll: {
      flexGrow: 0,
    },
    scrollContent: {
      paddingBottom: 8,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 64,
      paddingHorizontal: 20,
      paddingVertical: 10,
    },
    optionPressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    optionIcon: {
      width: 40,
      height: 40,
      borderRadius: tokens.radii.md,
      alignItems: "center",
      justifyContent: "center",
    },
    optionBody: {
      flex: 1,
      minWidth: 0,
    },
    optionTitle: {
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "600",
      color: theme.colors.onSurface,
    },
    optionDescription: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.colors.onSurfaceVariant,
    },
    sectionLabel: {
      marginTop: 12,
      marginBottom: 4,
      paddingHorizontal: 20,
      fontSize: 12,
      lineHeight: 16,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      color: theme.colors.onSurfaceVariant,
    },
    sourcesState: {
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 32,
      paddingVertical: 20,
    },
    sourcesEmptyText: {
      fontSize: 13,
      lineHeight: 20,
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
    },
  });
