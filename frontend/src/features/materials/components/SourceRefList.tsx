import type { SourceRef } from "@/api/types";
import { SourceRefChip } from "@/components/ui/SourceRefChip";
import { StyleSheet, View } from "react-native";

interface SourceRefListProps {
  refs: SourceRef[] | null | undefined;
  sourceId: string | null;
}

/** Wrapping row of citation chips; renders nothing without references. */
export function SourceRefList({ refs, sourceId }: SourceRefListProps) {
  if (!refs?.length) return null;
  return (
    <View style={styles.row}>
      {refs.map((ref, index) => (
        <SourceRefChip
          key={`${ref.chunkId}-${ref.page ?? "none"}-${index}`}
          sourceRef={ref}
          sourceId={sourceId}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 10,
  },
});
