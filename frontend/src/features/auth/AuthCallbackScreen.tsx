import { SecondaryButton } from "@/components/ui/Buttons";
import i18n from "@/i18n";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { Text, View } from "react-native";

// The active browser session redeems the code using its in-memory PKCE verifier.
// Opening an old link or cold-starting must never establish a session on its own.
export default function AuthCallbackScreen() {
  const theme = useAppTheme();
  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        padding: 24,
        gap: 24,
        backgroundColor: theme.colors.background,
      }}
    >
      <Text style={{ color: theme.colors.onSurface, textAlign: "center" }}>
        {i18n.t("auth.returningToApp")}
      </Text>
      <SecondaryButton
        label={i18n.t("auth.signInButton")}
        onPress={() => router.replace("/auth/sign-in")}
      />
    </View>
  );
}
