import { setOnUnauthenticated } from "@/api/client";
import { updateConsent as apiUpdateConsent, getMe, updateMe } from "@/api/endpoints/me";
import { ApiError } from "@/api/errors";
import type { Preferences, User } from "@/api/types";
import {
  isUiLanguage,
  markOnboardingComplete,
  restoreSavedLanguage,
  saveLanguage,
} from "@/features/onboarding/storage";
import i18n from "@/i18n";
import { useClerk } from "@clerk/expo";
import { useQueryClient } from "@tanstack/react-query";
import type React from "react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

interface AuthContextType {
  user: User | null;
  /** True while the signed-in account is being restored from the backend. */
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  hasConsent: boolean;
  /**
   * Set when a Clerk session exists but the account could not be loaded for a
   * reason other than an expired session (offline, server error). The app shows
   * a retry screen instead of silently signing the student out.
   */
  restoreError: unknown;
  retryRestore: () => void;
  signInClerk: () => Promise<User>;
  /** Development only: enter the app as a fake local user, without Clerk. */
  bypassSignIn: () => void;
  /** True while the development bypass account is active. */
  isBypassed: boolean;
  signOut: () => Promise<void>;
  acceptConsent: (version: string) => Promise<User>;
  updateUserPreferences: (prefs: Partial<Preferences>) => Promise<void>;
}

/**
 * The sign-in bypass exists only in development (Expo Go, dev clients), never
 * in a release APK. It fakes a local account so screens can be reached without
 * Clerk; API calls still go out without a token and the backend answers 401.
 */
export const SIGN_IN_BYPASS_AVAILABLE = __DEV__;

const BYPASS_USER: User = {
  id: "00000000-0000-0000-0000-000000000000",
  email: "dev@localhost",
  displayName: "Dev (bypass)",
  isGuest: false,
  preferences: { uiLanguage: "th", contentLanguage: "auto", level: "general", theme: "system" },
  consent: { aiProcessing: true, version: "dev", acceptedAt: null },
  createdAt: new Date(0).toISOString(),
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Errors that mean "this session is not valid", as opposed to "try again later". */
function isSessionRejected(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

async function applyAccountLanguage(user: User): Promise<void> {
  const language = user.preferences?.uiLanguage;
  if (!isUiLanguage(language)) return;
  try {
    await saveLanguage(language);
  } catch {
    // The in-memory language may still have changed; persistence is best effort.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreError, setRestoreError] = useState<unknown>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [isBypassed, setIsBypassed] = useState(false);

  const clerk = useClerk();
  const queryClient = useQueryClient();
  const sessionId = clerk.session?.id;

  // The device language applies before sign-in too (welcome and sign-in screens).
  useEffect(() => {
    void restoreSavedLanguage();
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: restoreAttempt re-runs the restore on demand.
  useEffect(() => {
    let cancelled = false;
    if (!clerk.loaded) return;
    setUser(null);
    setRestoreError(null);
    queryClient.clear();
    if (!sessionId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    (async () => {
      try {
        const me = await getMe();
        if (cancelled) return;
        setUser(me);
        await markOnboardingComplete();
        await applyAccountLanguage(me);
      } catch (error) {
        if (cancelled) return;
        setUser(null);
        if (!isSessionRejected(error)) setRestoreError(error);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clerk.loaded, sessionId, queryClient, restoreAttempt]);

  // A bypassed account has no token, so every API call is a 401: keep it signed in.
  useEffect(
    () => setOnUnauthenticated(() => (isBypassed ? undefined : setUser(null))),
    [isBypassed],
  );

  const bypassSignIn = useCallback(() => {
    if (!SIGN_IN_BYPASS_AVAILABLE) return;
    setIsBypassed(true);
    setRestoreError(null);
    setUser(BYPASS_USER);
  }, []);

  const retryRestore = useCallback(() => setRestoreAttempt((attempt) => attempt + 1), []);

  const signInClerk = useCallback(async (): Promise<User> => {
    const activeSessionId = clerk.session?.id;
    const me = await getMe();
    if (!activeSessionId || activeSessionId !== clerk.session?.id)
      throw new Error(i18n.t("errors.UNAUTHENTICATED"));
    setUser(me);
    setRestoreError(null);
    await markOnboardingComplete();
    await applyAccountLanguage(me);
    return me;
  }, [clerk]);

  const signOut = useCallback(async () => {
    try {
      await clerk.signOut();
    } finally {
      await queryClient.cancelQueries();
      queryClient.clear();
      setUser(null);
      setRestoreError(null);
      setIsBypassed(false);
    }
  }, [clerk, queryClient]);

  const acceptConsent = useCallback(
    async (version: string): Promise<User> => {
      const updated = await apiUpdateConsent({ aiProcessing: true, version });
      if (sessionId !== clerk.session?.id) throw new Error(i18n.t("errors.UNAUTHENTICATED"));
      setUser(updated);
      return updated;
    },
    [clerk, sessionId],
  );

  const updateUserPreferences = useCallback(
    async (prefs: Partial<Preferences>) => {
      if (!user) return;
      if (isBypassed) {
        setUser((prev) =>
          prev ? { ...prev, preferences: { ...prev.preferences, ...prefs } } : null,
        );
        return;
      }
      const previousUser = user;
      setUser((prev) =>
        prev ? { ...prev, preferences: { ...prev.preferences, ...prefs } } : null,
      );
      try {
        const updated = await updateMe({ preferences: prefs });
        if (sessionId !== clerk.session?.id) return;
        setUser(updated);
        if (isUiLanguage(prefs.uiLanguage)) await saveLanguage(prefs.uiLanguage);
      } catch (error) {
        if (sessionId === clerk.session?.id) setUser(previousUser);
        throw error;
      }
    },
    [clerk, sessionId, user, isBypassed],
  );

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isGuest: Boolean(user?.isGuest),
      hasConsent: Boolean(user?.consent?.aiProcessing),
      restoreError,
      retryRestore,
      signInClerk,
      bypassSignIn,
      isBypassed,
      signOut,
      acceptConsent,
      updateUserPreferences,
    }),
    [
      user,
      isLoading,
      restoreError,
      retryRestore,
      signInClerk,
      bypassSignIn,
      isBypassed,
      signOut,
      acceptConsent,
      updateUserPreferences,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
