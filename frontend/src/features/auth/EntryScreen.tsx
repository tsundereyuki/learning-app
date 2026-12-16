import { useAuth } from "@/auth/AuthProvider";
import { hasCompletedOnboarding } from "@/features/onboarding/storage";
import { useAppTheme } from "@/theme/useAppTheme";
import { useRouter } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

/**
 * App entry point. Signed-in students go straight to Home; everyone else sees
 * the intro once per device and then the sign-in screen.
 */
export default function EntryScreen() {
  const router = useRouter();
  const theme = useAppTheme();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (isAuthenticated) {
      router.replace("/(tabs)/home");
      return;
    }
    let cancelled = false;
    hasCompletedOnboarding().then((completed) => {
      if (!cancelled) router.replace(completed ? "/auth/sign-in" : "/(onboarding)/welcome");
    });
    return () => {
      cancelled = true;
    };
  }, [isLoading, isAuthenticated, router]);

  return <View style={{ flex: 1, backgroundColor: theme.colors.background }} />;
}
