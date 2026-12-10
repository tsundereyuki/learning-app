import { ApiError } from "@/api/errors";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { ONBOARDING_COMPLETE_KEY, UI_LANGUAGE_KEY } from "@/features/onboarding/storage";
import i18n from "@/i18n";
import { useClerk } from "@clerk/expo";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react-native";
import { Text } from "react-native";

// Rendering screens with icon fonts and i18n is slow on a cold, busy runner.
jest.setTimeout(30000);

const mockGetMe = jest.fn();

jest.mock("@/api/client", () => ({ setOnUnauthenticated: jest.fn(() => () => undefined) }));
jest.mock("@/api/endpoints/me", () => ({
  getMe: (...args: unknown[]) => mockGetMe(...args),
  updateMe: jest.fn(),
  updateConsent: jest.fn(),
}));

const account = {
  id: "user-1",
  email: "a@example.com",
  displayName: "A",
  isGuest: false,
  preferences: { uiLanguage: "en", contentLanguage: "auto", level: "general", theme: "system" },
  consent: { aiProcessing: true, version: "v1", acceptedAt: "2026-01-01T00:00:00.000Z" },
  createdAt: "2026-01-01T00:00:00.000Z",
};

let latest: ReturnType<typeof useAuth> | null = null;

function Probe() {
  latest = useAuth();
  return (
    <Text testID="state">
      {latest.isLoading ? "loading" : latest.isAuthenticated ? "signed-in" : "signed-out"}
      {latest.restoreError ? ":error" : ""}
    </Text>
  );
}

function mockSession(sessionId: string | null) {
  jest.mocked(useClerk).mockReturnValue({
    loaded: true,
    session: sessionId ? { id: sessionId } : null,
    signOut: jest.fn().mockResolvedValue(undefined),
  } as unknown as ReturnType<typeof useClerk>);
}

async function renderProvider() {
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

beforeEach(async () => {
  jest.clearAllMocks();
  latest = null;
  await i18n.changeLanguage("th");
});

afterAll(async () => {
  await i18n.changeLanguage("th");
});

it("restores the account, applies its language and remembers onboarding", async () => {
  mockSession("sess_1");
  mockGetMe.mockResolvedValue(account);
  await renderProvider();
  await waitFor(() => expect(screen.getByTestId("state").props.children[0]).toBe("signed-in"));
  expect(i18n.language).toBe("en");
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(UI_LANGUAGE_KEY, "en");
  expect(AsyncStorage.setItem).toHaveBeenCalledWith(ONBOARDING_COMPLETE_KEY, "true");
});

it("applies the device language before anyone signs in", async () => {
  mockSession(null);
  jest.mocked(AsyncStorage.getItem).mockResolvedValueOnce("en");
  await renderProvider();
  await waitFor(() => expect(i18n.language).toBe("en"));
  expect(screen.getByTestId("state").props.children[0]).toBe("signed-out");
  expect(mockGetMe).not.toHaveBeenCalled();
});

it("offers a retry instead of signing out when the server is unreachable", async () => {
  mockSession("sess_1");
  mockGetMe.mockRejectedValueOnce(ApiError.networkError()).mockResolvedValue(account);
  await renderProvider();
  await waitFor(() => expect(latest?.restoreError).toBeTruthy());
  expect(latest?.isAuthenticated).toBe(false);

  await act(() => latest?.retryRestore());
  await waitFor(() => expect(latest?.isAuthenticated).toBe(true));
  expect(latest?.restoreError).toBeNull();
  expect(mockGetMe).toHaveBeenCalledTimes(2);
});

it("treats a rejected session as signed out without a restore error", async () => {
  mockSession("sess_1");
  mockGetMe.mockRejectedValue(
    new ApiError({ status: 401, code: "UNAUTHENTICATED", message: "no", retryable: false }),
  );
  await renderProvider();
  await waitFor(() => expect(latest?.isLoading).toBe(false));
  expect(latest?.isAuthenticated).toBe(false);
  expect(latest?.restoreError).toBeNull();
});
