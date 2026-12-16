import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import { type AppTheme, useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScrollView, StyleSheet, View } from "react-native";
import { ScoreBadge } from "./components/ScoreBadge";
import { type StatTile, StatTiles } from "./components/StatTiles";

export interface CompleteAction {
  label: string;
  onPress: () => void;
  testID?: string;
}

interface StudyCompleteViewProps {
  title: string;
  summary: string;
  /** Quiz score in percent; omitted for flashcards. */
  percent?: number | null;
  tiles: StatTile[];
  primaryAction: CompleteAction;
  secondaryActions?: CompleteAction[];
}

/** End-of-session summary shown once every card / question has been answered. */
export function StudyCompleteView({
  title,
  summary,
  percent,
  tiles,
  primaryAction,
  secondaryActions = [],
}: StudyCompleteViewProps) {
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);

  return (
    <ScrollView contentContainerStyle={styles.content} testID="study-complete">
      <View style={styles.hero}>
        {typeof percent === "number" ? (
          <ScoreBadge percent={percent} />
        ) : (
          <View style={styles.iconCircle}>
            <MaterialCommunityIcons
              name="check-decagram-outline"
              size={40}
              color={theme.colors.onPrimaryContainer}
            />
          </View>
        )}
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.summary}>{summary}</Text>
      </View>

      {tiles.length > 0 ? <StatTiles tiles={tiles} /> : null}

      <View style={styles.actions}>
        <PrimaryButton
          label={primaryAction.label}
          onPress={primaryAction.onPress}
          testID={primaryAction.testID}
        />
        {secondaryActions.map((action) => (
          <SecondaryButton
            key={action.label}
            label={action.label}
            onPress={action.onPress}
            testID={action.testID}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const createStyles = (theme: AppTheme) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 20,
      paddingVertical: 24,
      gap: 28,
    },
    hero: {
      alignItems: "center",
      gap: 10,
    },
    iconCircle: {
      width: 80,
      height: 80,
      borderRadius: 40,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: theme.colors.primaryContainer,
      marginBottom: 4,
    },
    title: {
      fontSize: 22,
      fontWeight: "700",
      textAlign: "center",
      color: theme.colors.onSurface,
    },
    summary: {
      fontSize: 15,
      lineHeight: 22,
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
    },
    actions: {
      gap: 12,
    },
  });
