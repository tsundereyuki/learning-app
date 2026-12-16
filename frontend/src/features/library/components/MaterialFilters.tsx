import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { ScrollView, StyleSheet } from "react-native";
import type { MaterialFilter } from "../useLibrary";
import { FilterChip } from "./FilterChip";

const TYPE_FILTERS: { key: MaterialFilter; label: string }[] = [
  { key: "all", label: "library.filterAll" },
  { key: "summary", label: "enums.materialTypes.summary" },
  { key: "flashcards", label: "enums.materialTypes.flashcards" },
  { key: "quiz", label: "enums.materialTypes.quiz" },
];

interface MaterialFiltersProps {
  value: MaterialFilter;
  onChange: (filter: MaterialFilter) => void;
  savedOnly: boolean;
  onToggleSavedOnly: () => void;
}

export function MaterialFilters({
  value,
  onChange,
  savedOnly,
  onToggleSavedOnly,
}: MaterialFiltersProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      keyboardShouldPersistTaps="handled"
    >
      {TYPE_FILTERS.map((filter) => (
        <FilterChip
          key={filter.key}
          label={i18n.t(filter.label)}
          selected={value === filter.key}
          onPress={() => onChange(filter.key)}
        />
      ))}
      <FilterChip
        icon={savedOnly ? "bookmark" : "bookmark-outline"}
        label={i18n.t("library.savedOnly")}
        selected={savedOnly}
        onPress={onToggleSavedOnly}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: tokens.spacing.sm, paddingHorizontal: tokens.layout.screenPadding },
});
