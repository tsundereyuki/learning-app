import { EmptyState } from "@/components/ui/EmptyState";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { router } from "expo-router";
import type { IconName } from "../itemIcons";
import type { LibraryTab } from "../useLibrary";
import { IconTile } from "./ListPrimitives";

interface LibraryEmptyStateProps {
  tab: LibraryTab;
  /** A search or filter is active, so "empty" means "no matches". */
  filtered: boolean;
  onClearFilters: () => void;
}

const EMPTY: Record<LibraryTab, { icon: IconName; title: string; description: string }> = {
  sources: {
    icon: "file-document-multiple-outline",
    title: "library.emptySourcesTitle",
    description: "library.emptySourcesDesc",
  },
  materials: {
    icon: "book-open-page-variant-outline",
    title: "library.emptyMaterialsTitle",
    description: "library.emptyMaterialsDesc",
  },
  saved: {
    icon: "bookmark-outline",
    title: "library.emptySavedTitle",
    description: "library.emptySavedDesc",
  },
};

export function LibraryEmptyState({ tab, filtered, onClearFilters }: LibraryEmptyStateProps) {
  const theme = useAppTheme();
  if (filtered) {
    return (
      <EmptyState
        icon={
          <MaterialCommunityIcons name="magnify-close" size={40} color={theme.colors.outline} />
        }
        title={i18n.t("library.noResultsTitle")}
        description={i18n.t("library.noResultsDesc")}
        actionLabel={i18n.t("library.clearSearch")}
        onAction={onClearFilters}
      />
    );
  }
  const copy = EMPTY[tab];
  return (
    <EmptyState
      icon={<IconTile icon={copy.icon} tone="primary" size={64} />}
      title={i18n.t(copy.title)}
      description={i18n.t(copy.description)}
      actionLabel={tab === "sources" ? i18n.t("home.scanAction") : undefined}
      onAction={tab === "sources" ? () => router.push("/capture") : undefined}
    />
  );
}
