import i18n from "@/i18n";
import AsyncStorage from "@react-native-async-storage/async-storage";

/** Device-level keys. Account preferences live on the backend. */
export const UI_LANGUAGE_KEY = "app_ui_language";
export const ONBOARDING_COMPLETE_KEY = "onboarding_complete_v1";

export type UiLanguage = "th" | "en";

export function isUiLanguage(value: unknown): value is UiLanguage {
  return value === "th" || value === "en";
}

/** Apply the language chosen on this device, if any. Never throws. */
export async function restoreSavedLanguage(): Promise<UiLanguage | null> {
  try {
    const saved = await AsyncStorage.getItem(UI_LANGUAGE_KEY);
    if (!isUiLanguage(saved)) return null;
    if (i18n.language !== saved) await i18n.changeLanguage(saved);
    return saved;
  } catch {
    return null;
  }
}

/** Switch the UI language now and remember it for the next launch. */
export async function saveLanguage(language: UiLanguage): Promise<void> {
  await i18n.changeLanguage(language);
  await AsyncStorage.setItem(UI_LANGUAGE_KEY, language);
}

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(ONBOARDING_COMPLETE_KEY)) === "true";
  } catch {
    // Storage failures should not trap the user in the intro.
    return true;
  }
}

export async function markOnboardingComplete(): Promise<void> {
  try {
    await AsyncStorage.setItem(ONBOARDING_COMPLETE_KEY, "true");
  } catch {
    // Not critical: the worst case is seeing the intro again.
  }
}
