import type { ExtractionQuality, SourceKind, SourceStatus } from "@/api/types";
import type { AppTheme } from "@/theme/useAppTheme";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";

/** Glyph name from the MaterialCommunityIcons set used across the app. */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const SOURCE_KIND_ICON_NAMES: Record<SourceKind, IconName> = {
  images: "image-multiple-outline",
  pdf: "file-pdf-box",
  docx: "file-word-outline",
  txt: "file-document-outline",
};

/** Icon glyph for a source kind; unknown kinds fall back to a generic document. */
export function sourceKindIconName(kind: string): IconName {
  return SOURCE_KIND_ICON_NAMES[kind as SourceKind] ?? "file-document-outline";
}

const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  images: "IMG",
  pdf: "PDF",
  docx: "DOC",
  txt: "TXT",
};

/**
 * Short text badge for a source kind ("PDF", "IMG", ...).
 *
 * @deprecated Render `<SourceKindIcon kind={...} />` (or `sourceKindIconName`)
 * instead. Kept so existing callers that print the value as text keep working.
 */
export function sourceKindIcon(kind: string): string {
  return SOURCE_KIND_LABELS[kind as SourceKind] ?? "DOC";
}

export interface BadgeColors {
  bg: string;
  text: string;
}

/** Badge colors for a source (or job) status; unknown statuses use a neutral badge. */
export function sourceStatusColors(theme: AppTheme, status: string): BadgeColors {
  const { colors } = theme;
  switch (status) {
    case "ready":
    case "succeeded":
      return { bg: colors.successContainer, text: colors.onSuccessContainer };
    case "partial":
      return { bg: colors.warningContainer, text: colors.onWarningContainer };
    case "failed":
      return { bg: colors.errorContainer, text: colors.onErrorContainer };
    case "processing":
    case "running":
      return { bg: colors.infoContainer, text: colors.onInfoContainer };
    default:
      return { bg: colors.surfaceVariant, text: colors.onSurfaceVariant };
  }
}

/** Badge colors for the extraction quality of a processed source. */
export function extractionQualityColors(
  theme: AppTheme,
  quality: ExtractionQuality | string,
): BadgeColors {
  const { colors } = theme;
  switch (quality) {
    case "good":
      return { bg: colors.successContainer, text: colors.onSuccessContainer };
    case "fair":
      return { bg: colors.warningContainer, text: colors.onWarningContainer };
    case "poor":
    case "unreadable":
      return { bg: colors.errorContainer, text: colors.onErrorContainer };
    default:
      return { bg: colors.surfaceVariant, text: colors.onSurfaceVariant };
  }
}

export function isSourceUsable(status: string): boolean {
  return status === "ready" || status === "partial";
}

export function isSourceProcessing(status: SourceStatus | string | undefined): boolean {
  return status === "queued" || status === "processing";
}
