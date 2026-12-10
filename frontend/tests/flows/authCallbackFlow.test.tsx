import { useAuth } from "@/auth/AuthProvider";
import AuthCallbackScreen, { CALLBACK_STALL_MS } from "@/features/auth/AuthCallbackScreen";
import i18n from "@/i18n";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

// Rendering screens with icon fonts and i18n is slow on a cold, busy runner.
jest.setTimeout(30000);

jest.mock("@/auth/AuthProvider", () => ({ useAuth: jest.fn() }));
jest.mock("expo-router", () => ({ router: { replace: jest.fn() } }));

function authState(isAuthenticated: boolean, isLoading = false) {
  jest
    .mocked(useAuth)
    .mockReturnValue({ isAuthenticated, isLoading } as ReturnType<typeof useAuth>);
}

beforeEach(() => {
  jest.clearAllMocks();
});

it("finishes navigation after Clerk and the backend accept the account", async () => {
  authState(false, true);
  const tree = await render(<AuthCallbackScreen />);
  expect(router.replace).not.toHaveBeenCalled();

  authState(true);
  await tree.rerender(<AuthCallbackScreen />);
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
});

it("does not leave the callback before local profile loading finishes", async () => {
  authState(true, true);
  await render(<AuthCallbackScreen />);
  expect(router.replace).not.toHaveBeenCalled();
});

it("keeps an old callback from establishing a session and lets the user retry", async () => {
  authState(false);
  await render(<AuthCallbackScreen />);
  expect(router.replace).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.signInButton") }));
  expect(router.replace).toHaveBeenCalledWith("/auth/sign-in");
});

it("explains an expired link once the browser flow has clearly stalled", async () => {
  jest.useFakeTimers();
  try {
    authState(false);
    await render(<AuthCallbackScreen />);
    expect(screen.queryByText(i18n.t("auth.callbackStalledTitle"))).toBeNull();
    await act(() => jest.advanceTimersByTime(CALLBACK_STALL_MS));
    expect(screen.getByText(i18n.t("auth.callbackStalledTitle"))).toBeTruthy();
    expect(router.replace).not.toHaveBeenCalled();
  } finally {
    jest.useRealTimers();
  }
});
