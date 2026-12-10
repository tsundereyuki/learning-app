import { useAuth } from "@/auth/AuthProvider";
import { ONBOARDING_COMPLETE_KEY, UI_LANGUAGE_KEY } from "@/features/onboarding/storage";
import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import AsyncStorage from "@react-native-async-storage/async-storage";
/**
 * Onboarding flow (contract Section 8 + 9.1 + Section 13 "screen-level flows").
 *
 * first launch: entry -> welcome -> language -> Clerk sign-in -> consent modal over home
 * later launches: entry -> sign-in (or home when the account is restored)
 *
 * Consent is recorded only after Clerk sign-in, against the backend policy version.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type React from "react";
import { PaperProvider } from "react-native-paper";

// Rendering screens with icon fonts and i18n is slow on a cold, busy runner.
jest.setTimeout(30000);

const mockReplace = jest.fn();
const mockPush = jest.fn();
const mockBack = jest.fn();

const mockCreateGuestSession = jest.fn();
const mockUpdateConsent = jest.fn();
const mockGetMe = jest.fn();
const mockGetMeta = jest.fn();

jest.mock("expo-router", () => ({
  router: {
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  },
  useRouter: () => ({
    replace: (...args: unknown[]) => mockReplace(...args),
    push: (...args: unknown[]) => mockPush(...args),
    back: (...args: unknown[]) => mockBack(...args),
  }),
  useLocalSearchParams: () => ({}),
}));

jest.mock("@/auth/AuthProvider", () => ({ useAuth: jest.fn() }));

jest.mock("@/api/endpoints/me", () => ({
  getMe: (...args: unknown[]) => mockGetMe(...args),
  updateConsent: (...args: unknown[]) => mockUpdateConsent(...args),
}));

jest.mock("@/api/endpoints/meta", () => ({
  getMeta: (...args: unknown[]) => mockGetMeta(...args),
}));

const WelcomeScreen = require("../../app/(onboarding)/welcome").default;
const LanguageScreen = require("../../app/(onboarding)/language").default;
const { ConsentModal } = require("@/features/onboarding/ConsentModal");

const guestUser = {
  id: "guest-1",
  email: null,
  displayName: "Guest",
  isGuest: true,
  preferences: { uiLanguage: "th", contentLanguage: "auto", level: "general", theme: "system" },
  consent: { aiProcessing: false, version: null, acceptedAt: null },
  createdAt: "2026-01-01T00:00:00.000Z",
};

function withProviders(node: React.ReactElement) {
  return <PaperProvider theme={lightPaperTheme}>{node}</PaperProvider>;
}

describe("onboarding flow", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    jest.mocked(useAuth).mockReturnValue({
      user: { ...guestUser, id: "member-1", isGuest: false },
      isLoading: false,
      hasConsent: false,
      acceptConsent: async (version: string) => mockUpdateConsent({ aiProcessing: true, version }),
    } as unknown as ReturnType<typeof useAuth>);
    mockGetMeta.mockResolvedValue({
      consentVersion: "2026-10-v1",
      ai: { extraction: "live", generation: "live" },
    });
    mockUpdateConsent.mockResolvedValue({
      ...guestUser,
      consent: {
        aiProcessing: true,
        version: "2026-10-v1",
        acceptedAt: "2026-01-01T00:00:00.000Z",
      },
    });
    await i18n.changeLanguage("th");
  });

  it("walks through the three intro slides and then to the language screen", async () => {
    await render(withProviders(<WelcomeScreen />));

    // Slide 1 shows the first step of the intro.
    expect(screen.getByText(i18n.t("onboarding.step1Title"))).toBeTruthy();

    await fireEvent.press(screen.getByTestId("intro-next"));
    expect(screen.getByText(i18n.t("onboarding.step2Title"))).toBeTruthy();

    await fireEvent.press(screen.getByTestId("intro-next"));
    expect(screen.getByText(i18n.t("onboarding.step3Title"))).toBeTruthy();

    // The last slide starts the onboarding.
    await fireEvent.press(screen.getByTestId("intro-next"));
    expect(mockReplace).toHaveBeenCalledWith("/(onboarding)/language");
  });

  it("allows skipping the intro", async () => {
    await render(withProviders(<WelcomeScreen />));

    await fireEvent.press(screen.getByTestId("intro-skip"));

    expect(mockReplace).toHaveBeenCalledWith("/(onboarding)/language");
  });

  it("saves the language and requires Clerk sign-in before consent", async () => {
    await render(withProviders(<LanguageScreen />));

    // Thai is preselected (contract 9.1).
    expect(screen.getByTestId("language-th").props.accessibilityState).toEqual({ checked: true });
    expect(screen.getByTestId("language-en").props.accessibilityState).toEqual({ checked: false });

    await fireEvent.press(screen.getByTestId("language-continue"));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/auth/sign-in");
    });
    expect(mockCreateGuestSession).not.toHaveBeenCalled();
  });

  it("keeps the accept button disabled until the consent checkbox is ticked", async () => {
    await render(withProviders(<ConsentModal />));

    await waitFor(() => {
      expect(screen.getByTestId("consent-accept")).toBeTruthy();
    });

    expect(screen.getByTestId("consent-accept").props.accessibilityState).toMatchObject({
      disabled: true,
    });

    await fireEvent.press(screen.getByTestId("consent-checkbox"));

    expect(screen.getByTestId("consent-accept").props.accessibilityState).toMatchObject({
      disabled: false,
    });
  });

  it("records consent on the signed-in account without navigating away", async () => {
    await render(withProviders(<ConsentModal />));

    await waitFor(() => {
      expect(mockGetMeta).toHaveBeenCalledTimes(1);
    });

    await fireEvent.press(screen.getByTestId("consent-checkbox"));
    await fireEvent.press(screen.getByTestId("consent-accept"));

    await waitFor(() => {
      expect(mockUpdateConsent).toHaveBeenCalledWith({
        aiProcessing: true,
        version: "2026-10-v1",
      });
    });
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it("routes through sign-in before recording consent", async () => {
    const view = await render(withProviders(<WelcomeScreen />));

    // 1. welcome -> language
    await fireEvent.press(screen.getByTestId("intro-skip"));
    expect(mockReplace).toHaveBeenLastCalledWith("/(onboarding)/language");

    // 2. Language selection leads to Clerk sign-in.
    await view.rerender(withProviders(<LanguageScreen />));
    await fireEvent.press(screen.getByTestId("language-continue"));
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith("/auth/sign-in");
    });
    expect(mockReplace).toHaveBeenLastCalledWith("/auth/sign-in");

    // 3. After sign-in the consent modal appears over the app.
    await view.rerender(withProviders(<ConsentModal />));
    await waitFor(() => {
      expect(screen.getByTestId("consent-accept")).toBeTruthy();
    });
    await fireEvent.press(screen.getByTestId("consent-checkbox"));
    await fireEvent.press(screen.getByTestId("consent-accept"));
    await waitFor(() => {
      expect(mockUpdateConsent).toHaveBeenCalled();
    });
    expect(mockReplace).toHaveBeenLastCalledWith("/auth/sign-in");
  });
});

it.each([
  { name: "signed out", user: null, isLoading: false, hasConsent: false },
  { name: "restoring the account", user: guestUser, isLoading: true, hasConsent: false },
  { name: "previously accepted", user: guestUser, isLoading: false, hasConsent: true },
])("does not show consent when $name", async (auth) => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue(auth as unknown as ReturnType<typeof useAuth>);
  await render(withProviders(<ConsentModal />));
  expect(screen.queryByTestId("consent-modal")).toBeNull();
  expect(mockGetMeta).not.toHaveBeenCalled();
});

it("hides saved consent on remount and resets the checkbox for another account", async () => {
  const acceptConsent = jest.fn().mockResolvedValue(guestUser);
  const auth = { user: guestUser, isLoading: false, hasConsent: false, acceptConsent };
  jest.mocked(useAuth).mockReturnValue(auth as unknown as ReturnType<typeof useAuth>);
  mockGetMeta.mockResolvedValue({ consentVersion: "v1" });
  const view = await render(withProviders(<ConsentModal />));
  await waitFor(() => expect(screen.getByTestId("consent-checkbox")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("consent-checkbox"));
  await fireEvent.press(screen.getByTestId("consent-accept"));
  await waitFor(() => expect(acceptConsent).toHaveBeenCalledWith("v1"));
  jest
    .mocked(useAuth)
    .mockReturnValue({ ...auth, hasConsent: true } as unknown as ReturnType<typeof useAuth>);
  await view.rerender(withProviders(<ConsentModal />));
  expect(screen.queryByTestId("consent-modal")).toBeNull();
  await view.unmount();
  const restored = await render(withProviders(<ConsentModal />));
  expect(screen.queryByTestId("consent-modal")).toBeNull();
  jest.mocked(useAuth).mockReturnValue({
    ...auth,
    user: { ...guestUser, id: "another-account" },
  } as unknown as ReturnType<typeof useAuth>);
  await restored.rerender(withProviders(<ConsentModal />));
  expect(screen.getByTestId("consent-checkbox").props.accessibilityState.checked).toBe(false);
});

it("keeps the modal open and allows retry when saving fails", async () => {
  const acceptConsent = jest
    .fn()
    .mockRejectedValueOnce(new Error("Could not save consent"))
    .mockResolvedValue(guestUser);
  jest.mocked(useAuth).mockReturnValue({
    user: guestUser,
    isLoading: false,
    hasConsent: false,
    acceptConsent,
  } as unknown as ReturnType<typeof useAuth>);
  mockGetMeta.mockResolvedValue({ consentVersion: "v1" });
  await render(withProviders(<ConsentModal />));
  await waitFor(() => expect(screen.getByTestId("consent-checkbox")).toBeTruthy());
  await fireEvent.press(screen.getByTestId("consent-checkbox"));
  await fireEvent.press(screen.getByTestId("consent-accept"));
  await waitFor(() => expect(screen.getByText("Could not save consent")).toBeTruthy());
  expect(screen.getByTestId("consent-modal")).toBeTruthy();
  await fireEvent.press(screen.getByTestId("consent-accept"));
  await waitFor(() => expect(acceptConsent).toHaveBeenCalledTimes(2));
});

it("fails closed when the consent policy version cannot be loaded", async () => {
  jest.clearAllMocks();
  const acceptConsent = jest.fn().mockResolvedValue(guestUser);
  jest.mocked(useAuth).mockReturnValue({
    user: guestUser,
    isLoading: false,
    hasConsent: false,
    acceptConsent,
  } as unknown as ReturnType<typeof useAuth>);
  mockGetMeta.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({
    consentVersion: "v2",
  });
  await render(withProviders(<ConsentModal />));
  await waitFor(() =>
    expect(screen.getByText(i18n.t("onboarding.consentVersionError"))).toBeTruthy(),
  );
  await fireEvent.press(screen.getByTestId("consent-checkbox"));
  expect(screen.getByTestId("consent-accept").props.accessibilityState).toMatchObject({
    disabled: true,
  });
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("common.retry") }));
  await waitFor(() =>
    expect(screen.getByTestId("consent-accept").props.accessibilityState).toMatchObject({
      disabled: false,
    }),
  );
  await fireEvent.press(screen.getByTestId("consent-accept"));
  await waitFor(() => expect(acceptConsent).toHaveBeenCalledWith("v2"));
});

it("lets the student decline consent by signing out", async () => {
  jest.clearAllMocks();
  const signOut = jest.fn().mockResolvedValue(undefined);
  jest.mocked(useAuth).mockReturnValue({
    user: guestUser,
    isLoading: false,
    hasConsent: false,
    acceptConsent: jest.fn(),
    signOut,
  } as unknown as ReturnType<typeof useAuth>);
  mockGetMeta.mockResolvedValue({ consentVersion: "v1" });
  await render(withProviders(<ConsentModal />));
  await fireEvent.press(screen.getByTestId("consent-decline"));
  await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
});

it("marks onboarding complete when the language is confirmed", async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("th");
  await render(withProviders(<LanguageScreen />));
  await fireEvent.press(screen.getByTestId("language-en"));
  expect(screen.getByTestId("language-en").props.accessibilityState).toEqual({ checked: true });
  await fireEvent.press(screen.getByTestId("language-continue"));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/auth/sign-in"));
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(UI_LANGUAGE_KEY, "en");
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(ONBOARDING_COMPLETE_KEY, "true");
  expect(i18n.language).toBe("en");
  await i18n.changeLanguage("th");
});

it.each([
  { stored: null, target: "/(onboarding)/welcome" },
  { stored: "true", target: "/auth/sign-in" },
])(
  "sends a signed-out student to $target (onboarding flag: $stored)",
  async ({ stored, target }) => {
    jest.clearAllMocks();
    jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce(stored);
    jest.mocked(useAuth).mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
    } as unknown as ReturnType<typeof useAuth>);
    const Index = require("../../app/index").default;
    await render(<Index />);
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(target));
    expect(AsyncStorage.getItem).toHaveBeenCalledWith(ONBOARDING_COMPLETE_KEY);
  },
);

it("waits for the account to load before leaving the entry screen", async () => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({
    isAuthenticated: false,
    isLoading: true,
  } as unknown as ReturnType<typeof useAuth>);
  const Index = require("../../app/index").default;
  await render(<Index />);
  expect(mockReplace).not.toHaveBeenCalled();
});

it.each([false, true])("opens home after sign-in when saved consent is %s", async (hasConsent) => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    hasConsent,
  } as unknown as ReturnType<typeof useAuth>);
  const Index = require("../../app/index").default;
  await render(<Index />);
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home"));
  expect(mockReplace).not.toHaveBeenCalledWith("/(onboarding)/consent");
});
