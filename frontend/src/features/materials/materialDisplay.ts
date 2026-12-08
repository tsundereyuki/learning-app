import type { MaterialType } from "@/api/types";

const MATERIAL_TYPE_ICONS: Record<MaterialType, string> = {
  summary: "📄",
  flashcards: "🃏",
  quiz: "❓",
};

export function materialTypeIcon(type: MaterialType): string {
  return MATERIAL_TYPE_ICONS[type] ?? "📄";
}
