import type { MaterialSummary, Source } from "@/api/types";
import i18n from "@/i18n";
import { formatBytes, formatDate } from "@/lib/format";

/** Current UI language as accepted by the date formatter. */
export function currentLocale(): "th" | "en" {
  return i18n.language?.startsWith("en") ? "en" : "th";
}

/** Joins the non-empty parts of a metadata line with a middle dot. */
export function joinMeta(parts: (string | null | undefined | false)[]): string {
  return parts.filter(Boolean).join("  ·  ");
}

export function sourceMetaLine(source: Source, { withSize = false } = {}): string {
  return joinMeta([
    formatDate(source.createdAt, currentLocale()),
    source.pageCount > 0 ? i18n.t("source.pagesCount", { count: source.pageCount }) : null,
    withSize && source.sizeBytes > 0 ? formatBytes(source.sizeBytes) : null,
  ]);
}

/** "12 cards" / "10 questions"; summaries have no meaningful item count. */
export function materialCountText(material: Pick<MaterialSummary, "type" | "itemCount">) {
  if (material.type === "flashcards") {
    return i18n.t("material.cardsCount", { count: material.itemCount });
  }
  if (material.type === "quiz") {
    return i18n.t("material.questionsCount", { count: material.itemCount });
  }
  return null;
}

export function materialMetaLine(material: MaterialSummary): string {
  return joinMeta([
    i18n.t(`enums.materialTypes.${material.type}`),
    materialCountText(material),
    formatDate(material.createdAt, currentLocale()),
  ]);
}
