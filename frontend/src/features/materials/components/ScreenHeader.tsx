import { IconButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import type { IconName } from "../materialDisplay";

interface ScreenHeaderProps {
  title?: string;
  /** Small caption above the title (e.g. the material type). */
  eyebrow?: string;
  onClose?: () => void;
  /** "back" shows an arrow (pushed screens), "close" a cross (sheets, sessions). */
  closeVariant?: "back" | "close";
  closeLabel?: string;
  /** Trailing actions; an empty slot keeps the title centered. */
  right?: ReactNode;
  bordered?: boolean;
}

const SLOT_WIDTH = 88;

/** Compact top bar shared by the material and study screens. */
export function ScreenHeader({
  title,
  eyebrow,
  onClose,
  closeVariant = "back",
  closeLabel,
  right,
  bordered = false,
}: ScreenHeaderProps) {
  const { colors } = useAppTheme();
  const icon: IconName = closeVariant === "back" ? "arrow-left" : "close";
  const label =
    closeLabel ?? (closeVariant === "back" ? i18n.t("material.goBack") : i18n.t("common.close"));

  return (
    <View
      style={[
        styles.container,
        bordered && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={[styles.slot, styles.slotStart]}>
        {onClose ? (
          <IconButton
            icon={<MaterialCommunityIcons name={icon} size={22} color={colors.onSurface} />}
            onPress={onClose}
            accessibilityLabel={label}
            testID="screen-header-close"
          />
        ) : null}
      </View>
      <View style={styles.titleBlock}>
        {eyebrow ? (
          <Text style={[styles.eyebrow, { color: colors.onSurfaceVariant }]} numberOfLines={1}>
            {eyebrow}
          </Text>
        ) : null}
        {title ? (
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.onSurface }]}
            numberOfLines={1}
          >
            {title}
          </Text>
        ) : null}
      </View>
      <View style={[styles.slot, styles.slotEnd]}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 56,
    paddingHorizontal: 8,
  },
  slot: {
    width: SLOT_WIDTH,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  slotStart: {
    justifyContent: "flex-start",
  },
  slotEnd: {
    justifyContent: "flex-end",
  },
  titleBlock: {
    flex: 1,
    alignItems: "center",
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
  },
});
