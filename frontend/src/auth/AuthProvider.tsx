import { setOnUnauthenticated } from "@/api/client";
import { updateConsent as apiUpdateConsent, getMe, updateMe } from "@/api/endpoints/me";
import type { Preferences, User } from "@/api/types";
import i18n from "@/i18n";
import { useClerk } from "@clerk/expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import type React from "react";
import { createContext, useContext, useEffect, useState } from "react";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  hasConsent: boolean;
  signInClerk: () => Promise<User>;
  signOut: () => Promise<void>;
  acceptConsent: (version: string) => Promise<User>;
  updateUserPreferences: (prefs: Partial<Preferences>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clerk = useClerk();
  const queryClient = useQueryClient();
  const sessionId = clerk.session?.id;

  useEffect(() => {
    let cancelled = false;
    if (!clerk.loaded) return;
    setUser(null);
    queryClient.clear();
    if (!sessionId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    (async () => {
      try {
        const savedLang = await AsyncStorage.getItem("app_ui_language");
        if (savedLang === "en" || savedLang === "th") await i18n.changeLanguage(savedLang);
        const me = await getMe();
        if (cancelled) return;
        setUser(me);
        if (me.preferences?.uiLanguage) await i18n.changeLanguage(me.preferences.uiLanguage);
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [clerk.loaded, sessionId, queryClient]);

  useEffect(() => setOnUnauthenticated(() => setUser(null)), []);

  const signInClerk = async (): Promise<User> => {
    const activeSessionId = clerk.session?.id;
    const me = await getMe();
    if (!activeSessionId || activeSessionId !== clerk.session?.id)
      throw new Error(i18n.t("errors.UNAUTHENTICATED"));
    setUser(me);
    if (me.preferences?.uiLanguage) await i18n.changeLanguage(me.preferences.uiLanguage);
    return me;
  };

  const signOut = async () => {
    await clerk.signOut();
    await queryClient.cancelQueries();
    queryClient.clear();
    setUser(null);
  };

  const acceptConsent = async (version: string): Promise<User> => {
    const updated = await apiUpdateConsent({
      aiProcessing: true,
      version,
    });
    if (sessionId !== clerk.session?.id) throw new Error(i18n.t("errors.UNAUTHENTICATED"));
    setUser(updated);
    return updated;
  };

  const updateUserPreferences = async (prefs: Partial<Preferences>) => {
    if (!user) return;
    const previousUser = user;
    setUser((prev) => (prev ? { ...prev, preferences: { ...prev.preferences, ...prefs } } : null));
    try {
      const updated = await updateMe({ preferences: prefs });
      if (sessionId !== clerk.session?.id) return;
      setUser(updated);
      if (prefs.uiLanguage) {
        await i18n.changeLanguage(prefs.uiLanguage);
        await AsyncStorage.setItem("app_ui_language", prefs.uiLanguage);
      }
    } catch (error) {
      if (sessionId === clerk.session?.id) setUser(previousUser);
      throw error;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        isGuest: Boolean(user?.isGuest),
        hasConsent: Boolean(user?.consent?.aiProcessing),
        signInClerk,
        signOut,
        acceptConsent,
        updateUserPreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
