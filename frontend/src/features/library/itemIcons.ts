import type { JobType, MaterialType, SourceKind } from "@/api/types";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import type { IconTileTone } from "./components/ListPrimitives";

/** A MaterialCommunityIcons glyph name. */
export type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

const SOURCE_KIND_ICONS: Record<SourceKind, IconName> = {
  images: "image-multiple-outline",
  pdf: "file-pdf-box",
  docx: "file-word-outline",
  txt: "file-document-outline",
};

const MATERIAL_TYPE_ICONS: Record<MaterialType, IconName> = {
  summary: "text-box-outline",
  flashcards: "cards-outline",
  quiz: "help-circle-outline",
};

const MATERIAL_TYPE_TONES: Record<MaterialType, IconTileTone> = {
  summary: "info",
  flashcards: "primary",
  quiz: "tertiary",
};

const JOB_TYPE_ICONS: Record<JobType, IconName> = {
  source_processing: "file-cog-outline",
  generate_summary: "text-box-outline",
  generate_flashcards: "cards-outline",
  generate_quiz: "help-circle-outline",
};

export function sourceKindIconName(kind: string): IconName {
  return SOURCE_KIND_ICONS[kind as SourceKind] ?? "file-document-outline";
}

export function materialTypeIconName(type: string): IconName {
  return MATERIAL_TYPE_ICONS[type as MaterialType] ?? "file-document-outline";
}

export function materialTypeTone(type: string): IconTileTone {
  return MATERIAL_TYPE_TONES[type as MaterialType] ?? "neutral";
}

export function jobTypeIconName(type: string): IconName {
  return JOB_TYPE_ICONS[type as JobType] ?? "cog-outline";
}
