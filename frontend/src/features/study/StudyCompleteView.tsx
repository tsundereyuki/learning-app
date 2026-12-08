import { PrimaryButton } from "@/components/ui/Buttons";
import { Text } from "@/components/ui/Typography";
import i18n from "@/i18n";
import { tokens } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";

/** Celebration card shown once every flashcard / question of a session is answered. */
export function StudyCompleteView({ summary }: { summary: string }) {
  const theme = useAppTheme();
  return (
    <ScrollView
      contentContainerStyle={{
        padding: 20,
        flexGrow: 1,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <View
        style={{
          backgroundColor: theme.colors.surface,
          borderRadius: tokens.radii["2xl"],
          padding: 32,
          alignItems: "center",
          borderWidth: 1,
          borderColor: theme.colors.outlineVariant,
        }}
      >
        <Text style={{ color: theme.colors.onSurface, fontSize: 48, marginBottom: 16 }}>🎉</Text>
        <Text
          style={{
            fontSize: 24,
            fontWeight: "700",
            color: theme.colors.onSurface,
            marginBottom: 8,
          }}
        >
          {i18n.t("study.completedTitle")}
        </Text>
        <Text
          style={{
            fontSize: 16,
            color: theme.colors.onSurfaceVariant,
            textAlign: "center",
            marginBottom: 24,
          }}
        >
          {summary}
        </Text>
        <PrimaryButton
          label={i18n.t("study.returnHome")}
          onPress={() => router.replace("/")}
          style={{ minWidth: 200 }}
        />
      </View>
    </ScrollView>
  );
}
