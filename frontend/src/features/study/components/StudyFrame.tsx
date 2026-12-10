import { ScreenHeader } from "@/features/materials/components/ScreenHeader";
import { useAppTheme } from "@/theme/useAppTheme";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface StudyFrameProps {
  title?: string;
  eyebrow?: string;
  onClose?: () => void;
  children: ReactNode;
}

/** Safe-area screen with the close header used by every study screen state. */
export function StudyFrame({ title, eyebrow, onClose, children }: StudyFrameProps) {
  const { colors } = useAppTheme();
  return (
    <SafeAreaView
      style={[styles.screen, { backgroundColor: colors.background }]}
      edges={["top", "bottom"]}
    >
      <ScreenHeader title={title} eyebrow={eyebrow} onClose={onClose} closeVariant="close" />
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
});
