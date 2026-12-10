import type {
  FlashcardsContent,
  Material,
  MaterialType,
  QuizContent,
  SummaryContent,
} from "@/api/types";
import i18n from "@/i18n";
import type { AppTheme } from "@/theme/useAppTheme";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

/** A MaterialCommunityIcons glyph name. */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const MATERIAL_TYPE_ICON_NAMES: Record<MaterialType, IconName> = {
  summary: "text-box-outline",
  flashcards: "cards-outline",
  quiz: "help-circle-outline",
};

/** Icon (MaterialCommunityIcons name) that represents a material type. */
export function materialTypeIconName(type: MaterialType): IconName {
  return MATERIAL_TYPE_ICON_NAMES[type] ?? "file-document-outline";
}

/**
 * @deprecated Use `materialTypeIconName` with `<MaterialCommunityIcons />`, or
 * the `MaterialTypeIcon` component. Kept for older importers: it now returns
 * the icon name instead of an emoji, so it must not be rendered as text.
 */
export function materialTypeIcon(type: MaterialType): IconName {
  return materialTypeIconName(type);
}

export interface MaterialTypeColors {
  bg: string;
  text: string;
}

/** Restrained accent pair (container + foreground) for a material type. */
export function materialTypeColors(theme: AppTheme, type: MaterialType): MaterialTypeColors {
  const { colors } = theme;
  switch (type) {
    case "summary":
      return { bg: colors.infoContainer, text: colors.onInfoContainer };
    case "flashcards":
      return { bg: colors.primaryContainer, text: colors.onPrimaryContainer };
    case "quiz":
      return { bg: colors.tertiaryContainer, text: colors.onTertiaryContainer };
    default:
      return { bg: colors.surfaceVariant, text: colors.onSurfaceVariant };
  }
}

export function isSummaryContent(content: unknown): content is SummaryContent {
  return typeof content === "object" && content !== null && "keyPoints" in content;
}

export function isFlashcardsContent(content: unknown): content is FlashcardsContent {
  return typeof content === "object" && content !== null && "cards" in content;
}

export function isQuizContent(content: unknown): content is QuizContent {
  return typeof content === "object" && content !== null && "questions" in content;
}

/** Number of study items in a material (key points for a summary). */
export function materialItemCount(material: Pick<Material, "type" | "content">): number {
  const { content } = material;
  if (material.type === "flashcards" && isFlashcardsContent(content)) return content.cards.length;
  if (material.type === "quiz" && isQuizContent(content)) return content.questions.length;
  if (material.type === "summary" && isSummaryContent(content)) {
    return content.keyPoints?.length ?? 0;
  }
  return 0;
}

/** "12 cards", "10 questions" or "5 key points", depending on the type. */
export function materialCountLabel(type: MaterialType, count: number): string {
  switch (type) {
    case "flashcards":
      return i18n.t("material.cardsCount", { count });
    case "quiz":
      return i18n.t("material.questionsCount", { count });
    default:
      return i18n.t("material.keyPointsCount", { count });
  }
}
