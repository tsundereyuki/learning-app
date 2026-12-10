import type { SourceRef } from "@/api/types";
import { Chip } from "@/components/ui/Badge";
import { useRouter } from "expo-router";
import { useTranslation } from "react-i18next";
import type { StyleProp, ViewStyle } from "react-native";

interface SourceRefChipProps {
  sourceRef: SourceRef;
  /** The cited source. Without it there is nothing to open, so no chip is shown. */
  sourceId?: string | null;
  style?: StyleProp<ViewStyle>;
}

/** A citation chip that opens the cited chunk of the source text. */
export function SourceRefChip({ sourceRef, sourceId, style }: SourceRefChipProps) {
  const router = useRouter();
  const { t } = useTranslation();

  if (!sourceId) return null;

  const label =
    sourceRef.page != null ? t("study.pageRef", { page: sourceRef.page }) : sourceRef.chunkId;

  return (
    <Chip
      label={label}
      icon="file-document-outline"
      accessibilityRole="link"
      accessibilityLabel={t("study.sourceRefLabel", { label })}
      onPress={() =>
        router.push({
          pathname: "/source/[id]/text",
          params: { id: sourceId, chunk: sourceRef.chunkId },
        })
      }
      style={style}
    />
  );
}
