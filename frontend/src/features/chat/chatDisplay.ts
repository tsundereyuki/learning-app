import type { Conversation, Grounding, SourceKind } from "@/api/types";
import i18n from "@/i18n";
import { formatDate } from "@/lib/format";
import type { AppTheme } from "@/theme/useAppTheme";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Longest message the backend accepts. */
export const MAX_MESSAGE_CHARS = 4000;

/** The character counter only appears once a draft gets close to the limit. */
export const CHAR_COUNT_VISIBLE_FROM = Math.floor(MAX_MESSAGE_CHARS * 0.8);

type Locale = "th" | "en";

function currentLocale(): Locale {
  return i18n.language?.startsWith("en") ? "en" : "th";
}

/** Display title of a conversation, falling back to a generic name. */
export function conversationTitle(conversation: Pick<Conversation, "title" | "sourceId">): string {
  const title = conversation.title?.trim();
  if (title) return title;
  return conversation.sourceId ? i18n.t("chat.newChatWithSource") : i18n.t("chat.generalChat");
}

/**
 * Compact timestamp for the inbox: the time for today, the weekday within the
 * last week and a short date otherwise.
 */
export function formatConversationTime(value: string, now: Date = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const locale = currentLocale();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  if (date.getTime() >= startOfToday) {
    return formatDate(date, locale, {
      year: undefined,
      month: undefined,
      day: undefined,
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (date.getTime() >= startOfToday - 6 * dayMs) {
    return formatDate(date, locale, {
      year: undefined,
      month: undefined,
      day: undefined,
      weekday: "short",
    });
  }
  const sameYear = date.getFullYear() === now.getFullYear();
  return formatDate(date, locale, sameYear ? { year: undefined } : undefined);
}

/** Short date used in the document picker. */
export function formatShortDate(value: string): string {
  return formatDate(value, currentLocale());
}

const SOURCE_KIND_ICONS: Record<SourceKind, IconName> = {
  images: "image-multiple-outline",
  pdf: "file-pdf-box",
  docx: "file-word-outline",
  txt: "file-document-outline",
};

export function sourceKindIconName(kind: string): IconName {
  return SOURCE_KIND_ICONS[kind as SourceKind] ?? "file-document-outline";
}

interface GroundingMeta {
  icon: IconName;
  labelKey: string;
  background: string;
  foreground: string;
}

/** Icon, label and colors that describe where an answer came from. */
export function groundingMeta(theme: AppTheme, grounding: Grounding): GroundingMeta {
  const { colors } = theme;
  switch (grounding) {
    case "source":
      return {
        icon: "file-check-outline",
        labelKey: "chat.groundingSource",
        background: colors.infoContainer,
        foreground: colors.onInfoContainer,
      };
    case "mixed":
      return {
        icon: "file-swap-outline",
        labelKey: "chat.groundingMixed",
        background: colors.warningContainer,
        foreground: colors.onWarningContainer,
      };
    case "insufficient_source":
      return {
        icon: "file-alert-outline",
        labelKey: "chat.groundingInsufficient",
        background: colors.errorContainer,
        foreground: colors.onErrorContainer,
      };
    default:
      return {
        icon: "lightbulb-outline",
        labelKey: "chat.groundingGeneral",
        background: colors.surfaceVariant,
        foreground: colors.onSurfaceVariant,
      };
  }
}
