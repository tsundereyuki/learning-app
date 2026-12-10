import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { type Href, router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import type { IconName } from "../sourceDisplay";
import { SectionCard } from "./SectionCard";

interface StudyAction {
  key: string;
  icon: IconName;
  labelKey: string;
  descriptionKey: string;
  href: (sourceId: string) => Href;
}

const ACTIONS: StudyAction[] = [
  {
    key: "summary",
    icon: "text-box-outline",
    labelKey: "source.generateSummary",
    descriptionKey: "source.generateSummaryDesc",
    href: (id) => `/source/${id}/generate?type=summary`,
  },
  {
    key: "flashcards",
    icon: "cards-outline",
    labelKey: "source.generateFlashcards",
    descriptionKey: "source.generateFlashcardsDesc",
    href: (id) => `/source/${id}/generate?type=flashcards`,
  },
  {
    key: "quiz",
    icon: "help-circle-outline",
    labelKey: "source.generateQuiz",
    descriptionKey: "source.generateQuizDesc",
    href: (id) => `/source/${id}/generate?type=quiz`,
  },
  {
    key: "chat",
    icon: "chat-outline",
    labelKey: "source.askTiw",
    descriptionKey: "source.askTiwDesc",
    href: (id) => `/chat/new?sourceId=${id}`,
  },
];

/** Entry points for generating study material from a usable source. */
export function StudyActions({ sourceId }: { sourceId: string }) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <SectionCard title={i18n.t("source.studySection")}>
      <View style={styles.grid}>
        {ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            accessibilityRole="button"
            accessibilityLabel={i18n.t(action.labelKey)}
            accessibilityHint={i18n.t(action.descriptionKey)}
            onPress={() => router.push(action.href(sourceId))}
            style={({ pressed }) => [styles.tile, pressed && styles.tilePressed]}
          >
            <View style={styles.iconTile}>
              <MaterialCommunityIcons
                name={action.icon}
                size={tokens.iconSize.md}
                color={theme.colors.onPrimaryContainer}
              />
            </View>
            <Text style={styles.label}>{i18n.t(action.labelKey)}</Text>
            <Text style={styles.description} numberOfLines={2}>
              {i18n.t(action.descriptionKey)}
            </Text>
          </Pressable>
        ))}
      </View>
    </SectionCard>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    grid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: tokens.spacing.md,
    },
    tile: {
      flexBasis: "47%",
      flexGrow: 1,
      gap: tokens.spacing.xs,
      padding: tokens.spacing.md,
      borderRadius: tokens.radii.md,
      borderWidth: 1,
      borderColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },
    tilePressed: {
      backgroundColor: theme.colors.surfaceVariant,
    },
    iconTile: {
      width: 36,
      height: 36,
      borderRadius: tokens.radii.sm,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
      marginBottom: tokens.spacing.xs,
    },
    label: {
      ...tokens.typography.label,
      color: theme.colors.onSurface,
    },
    description: {
      ...tokens.typography.caption,
      color: theme.colors.onSurfaceVariant,
    },
  });
