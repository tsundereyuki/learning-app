import "../src/global.css";
import { createQueryClient, setupFocusManager } from "@/api/queryClient";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { LaunchSplash, RestoreErrorScreen } from "@/features/auth/LaunchScreen";
import { ConsentModal } from "@/features/onboarding/ConsentModal";
import { setupNetworkManager } from "@/lib/network";
import { AppThemeProvider, darkTheme, lightTheme } from "@/theme/appTheme";
import { useAppFonts } from "@/theme/fonts";
import { ClerkProvider } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { PortalHost } from "@rn-primitives/portal";
import { QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Appearance } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Uniwind } from "uniwind";

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";

// Keep the native splash up until fonts and the saved account are ready.
void SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  // One client for the whole app; created lazily so it is not shared between
  // fast refreshes.
  const [queryClient] = useState(() => createQueryClient());

  useEffect(() => {
    setupNetworkManager();
    return setupFocusManager();
  }, []);

  return (
    <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SafeAreaProvider>
            <AppShell />
          </SafeAreaProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function useColorScheme(preference: "light" | "dark" | "system"): "light" | "dark" | null {
  const [systemScheme, setSystemScheme] = useState(Appearance.getColorScheme());

  useEffect(() => {
    Appearance.setColorScheme(preference === "system" ? "unspecified" : preference);
    setSystemScheme(Appearance.getColorScheme());
    const subscription = Appearance.addChangeListener(({ colorScheme }) =>
      setSystemScheme(colorScheme),
    );
    return () => subscription.remove();
  }, [preference]);

  if (preference !== "system") return preference;
  return systemScheme === "light" || systemScheme === "dark" ? systemScheme : null;
}

function AppShell() {
  const { fontsLoaded, fontError } = useAppFonts();
  const { isLoading: authLoading, isAuthenticated, restoreError, user } = useAuth();
  const colorScheme = useColorScheme(user?.preferences?.theme ?? "system");
  const theme = colorScheme === "dark" ? darkTheme : lightTheme;

  // Keep the Tailwind (Uniwind) theme in step with the app theme.
  useEffect(() => {
    Uniwind.setTheme(theme.dark ? "dark" : "light");
  }, [theme]);
  // A font error is not fatal: the app falls back to system fonts.
  const fontsSettled = fontsLoaded || Boolean(fontError);
  // Only the first launch waits for the account. Later reloads (sign-in, account
  // switch) keep the navigator mounted so screens are not torn down mid-flow.
  const [booted, setBooted] = useState(false);

  useEffect(() => {
    if (fontsSettled && !authLoading) setBooted(true);
  }, [fontsSettled, authLoading]);

  useEffect(() => {
    if (booted) void SplashScreen.hideAsync().catch(() => undefined);
  }, [booted]);

  const navigationTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: theme.colors.background,
        card: theme.colors.surface,
        text: theme.colors.onSurface,
        border: theme.colors.outlineVariant,
        primary: theme.colors.primary,
      },
    };
  }, [theme]);

  let content: ReactNode;
  if (!booted) {
    content = <LaunchSplash />;
  } else if (restoreError && !isAuthenticated) {
    content = <RestoreErrorScreen />;
  } else {
    content = (
      <ThemeProvider value={navigationTheme}>
        <Stack
          screenOptions={{
            headerShown: false,
            gestureEnabled: true,
            contentStyle: { backgroundColor: theme.colors.background },
          }}
        >
          {/* Entry point: decides between intro, sign-in and home. */}
          <Stack.Screen name="index" options={{ animation: "none" }} />
          {/* Reached from the OAuth browser in either auth state. */}
          <Stack.Screen name="auth/callback" options={{ animation: "fade" }} />
          <Stack.Screen name="auth/legacy-sign-in" options={{ animation: "none" }} />
          <Stack.Screen name="(onboarding)/consent" options={{ animation: "none" }} />

          <Stack.Protected guard={!isAuthenticated} redirectTo="/">
            <Stack.Screen name="(onboarding)/welcome" options={{ animation: "fade" }} />
            <Stack.Screen name="(onboarding)/language" />
            <Stack.Screen name="auth/sign-in" options={{ animation: "fade" }} />
            <Stack.Screen name="auth/register" />
          </Stack.Protected>

          <Stack.Protected guard={isAuthenticated} redirectTo="/">
            <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
            <Stack.Screen name="capture" options={{ presentation: "fullScreenModal" }} />
            <Stack.Screen name="capture-review" options={{ presentation: "fullScreenModal" }} />
            <Stack.Screen name="import" options={{ presentation: "formSheet" }} />
            <Stack.Screen name="source/[id]" />
            <Stack.Screen name="source/[id]/text" />
            <Stack.Screen name="source/[id]/generate" options={{ presentation: "formSheet" }} />
            <Stack.Screen name="material/[id]" />
            <Stack.Screen name="study/flashcards/[materialId]" />
            <Stack.Screen name="study/quiz/[materialId]" />
            <Stack.Screen name="study/result/[sessionId]" />
            <Stack.Screen name="chat/[conversationId]" />
          </Stack.Protected>
        </Stack>
        <ConsentModal />
      </ThemeProvider>
    );
  }

  return (
    <AppThemeProvider theme={theme}>
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      {content}
      <PortalHost />
    </AppThemeProvider>
  );
}
