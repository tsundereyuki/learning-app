import { setOnUnauthenticated } from "@/api/client";
import {
  type SocialProvider,
  createGuestSession,
  loginAccount,
  logoutAccount,
  refreshTokens,
  registerAccount,
} from "@/api/endpoints/auth";
import { updateConsent as apiUpdateConsent, getMe, updateMe } from "@/api/endpoints/me";
import type { AuthResponse, Preferences, User } from "@/api/types";
import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type React from "react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { persistAuthTokens } from "./session";
import { tokenStore } from "./tokenStore";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isGuest: boolean;
  hasConsent: boolean;
  startGuestSession: () => Promise<User>;
  signIn: (params: { email: string; password: string }) => Promise<User>;
  signInSocial: (provider: SocialProvider) => Promise<User | null>;
  signInClerk: (token: string) => Promise<User>;
  register: (params: { email: string; password: string; displayName?: string }) => Promise<User>;
  signOut: () => Promise<void>;
  acceptConsent: (version: string) => Promise<User>;
  updateUserPreferences: (prefs: Partial<Preferences>) => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const initAuth = useCallback(async () => {
    try {
      // Load saved language if any
      const savedLang = await AsyncStorage.getItem("app_ui_language");
      if (savedLang === "en" || savedLang === "th") {
        await i18n.changeLanguage(savedLang);
      }

      const refreshToken = await tokenStore.getRefreshToken();
      if (!refreshToken) {
        setIsLoading(false);
        return;
      }

      const res = await refreshTokens(refreshToken);
      await persistAuthTokens(res.tokens);

      const me = await getMe();
      setUser(me);

      if (me.preferences?.uiLanguage) {
        await i18n.changeLanguage(me.preferences.uiLanguage);
      }
    } catch {
      await tokenStore.clearTokens();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setOnUnauthenticated(() => {
      setUser(null);
    });
    initAuth();
  }, [initAuth]);

  const acceptSession = async (res: AuthResponse, applyLanguage = false): Promise<User> => {
    await persistAuthTokens(res.tokens);
    setUser(res.user);
    if (applyLanguage && res.user.preferences?.uiLanguage) {
      await i18n.changeLanguage(res.user.preferences.uiLanguage);
    }
    return res.user;
  };

  const startGuestSession = async (): Promise<User> => acceptSession(await createGuestSession());

  const signIn = async (params: { email: string; password: string }): Promise<User> => {
    return acceptSession(await loginAccount(params), true);
  };

  const signInSocial = async (provider: SocialProvider): Promise<User | null> => {
    const { signInWithSocialProvider } = await import("./socialLogin");
    const res = await signInWithSocialProvider(provider);
    if (!res) return null;
    return acceptSession(res, true);
  };

  const signInClerk = async (token: string): Promise<User> => {
    const { exchangeClerkSession } = await import("@/api/endpoints/auth");
    return acceptSession(await exchangeClerkSession(token), true);
  };

  const register = async (params: {
    email: string;
    password: string;
    displayName?: string;
  }): Promise<User> => {
    return acceptSession(await registerAccount(params));
  };

  const signOut = async () => {
    try {
      const refreshToken = await tokenStore.getRefreshToken();
      if (refreshToken) {
        await logoutAccount(refreshToken);
      }
    } catch {
      // Ignore
    } finally {
      await tokenStore.clearTokens();
      setUser(null);
      if (process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) {
        const { getClerkInstance } = await import("@clerk/expo");
        await getClerkInstance().signOut();
      }
    }
  };

  const acceptConsent = async (version: string): Promise<User> => {
    const updated = await apiUpdateConsent({
      aiProcessing: true,
      version,
    });
    setUser(updated);
    return updated;
  };

  const updateUserPreferences = async (prefs: Partial<Preferences>) => {
    if (!user) return;
    const previousUser = user;
    setUser((prev) => (prev ? { ...prev, preferences: { ...prev.preferences, ...prefs } } : null));
    try {
      const updated = await updateMe({ preferences: prefs });
      setUser(updated);
      if (prefs.uiLanguage) {
        await i18n.changeLanguage(prefs.uiLanguage);
        await AsyncStorage.setItem("app_ui_language", prefs.uiLanguage);
      }
    } catch (error) {
      setUser(previousUser);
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
        startGuestSession,
        signIn,
        signInSocial,
        signInClerk,
        register,
        signOut,
        acceptConsent,
        updateUserPreferences,
        setUser,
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
