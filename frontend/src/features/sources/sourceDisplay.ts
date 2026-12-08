import type { SourceKind } from "@/api/types";
import type { AppTheme } from "@/theme/useAppTheme";

const SOURCE_KIND_ICONS: Record<SourceKind, string> = {
  images: "📷",
  pdf: "📄",
  docx: "📝",
  txt: "📄",
};

export function sourceKindIcon(kind: string): string {
  return SOURCE_KIND_ICONS[kind as SourceKind] ?? "📄";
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

export function isSourceUsable(status: string): boolean {
  return status === "ready" || status === "partial";
}
