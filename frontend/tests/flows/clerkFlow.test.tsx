import { getClerkAvailability } from "@/api/endpoints/auth";
import { useAuth } from "@/auth/AuthProvider";
import { ClerkAccountScreen } from "@/features/auth/ClerkAccountScreen";
import i18n from "@/i18n";
import { useClerk } from "@clerk/expo";
import { useHostedAuth } from "@clerk/expo/hosted-auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { makeRedirectUri } from "expo-auth-session";
import { router } from "expo-router";

jest.mock("@/api/endpoints/auth", () => ({ getClerkAvailability: jest.fn() }));
jest.mock("@/auth/AuthProvider", () => ({ useAuth: jest.fn() }));
jest.mock("expo-router", () => ({ router: { replace: jest.fn(), push: jest.fn() } }));
jest.mock("expo-auth-session", () => ({ makeRedirectUri: jest.fn() }));
const exchange = jest.fn();
const start = jest.fn();
const getToken = jest.fn();

beforeEach(async () => {
  jest.clearAllMocks();
  jest.mocked(makeRedirectUri).mockReturnValue("exp://192.168.1.39:8081/--/auth/callback");
  await i18n.changeLanguage("en");
  jest.mocked(getClerkAvailability).mockResolvedValue({ enabled: true });
  jest
    .mocked(useClerk)
    .mockReturnValue({ loaded: true, session: { getToken } } as unknown as ReturnType<
      typeof useClerk
    >);
  jest.mocked(useHostedAuth).mockReturnValue({ startHostedAuth: start });
  jest
    .mocked(useAuth)
    .mockReturnValue({ signInClerk: exchange } as unknown as ReturnType<typeof useAuth>);
  getToken.mockResolvedValue("session-proof");
  exchange.mockResolvedValue({ id: "local-user" });
});

async function showScreen() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(
    <QueryClientProvider client={client}>
      <ClerkAccountScreen mode="sign-in" />
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.signInButton") }));
}

it("exchanges a verified session and navigates after accepting the local account", async () => {
  await showScreen();
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/"));
  expect(exchange).toHaveBeenCalledWith();
});

it("keeps existing sign-in available when the backend has not been upgraded", async () => {
  jest.mocked(getClerkAvailability).mockResolvedValue({ enabled: false });
  await showScreen();
  await waitFor(() =>
    expect(screen.getByText(i18n.t("auth.clerkBackendUnavailable"))).toBeTruthy(),
  );
  expect(start).not.toHaveBeenCalled();
  expect(exchange).not.toHaveBeenCalled();
});

it("leaves the current account alone after browser cancellation", async () => {
  jest
    .mocked(useClerk)
    .mockReturnValue({ loaded: true, session: null } as unknown as ReturnType<typeof useClerk>);
  start.mockResolvedValue({ createdSessionId: null });
  await showScreen();
  await waitFor(() => expect(start).toHaveBeenCalled());
  expect(exchange).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});

it.each(["exp://192.168.1.39:8081/--/auth/callback", "thaistudy://auth/callback"])(
  "uses the runtime callback %s for hosted authentication",
  async (redirectUrl) => {
    jest.mocked(makeRedirectUri).mockReturnValue(redirectUrl);
    jest
      .mocked(useClerk)
      .mockReturnValue({ loaded: true, session: null } as unknown as ReturnType<typeof useClerk>);
    start.mockResolvedValue({ createdSessionId: null });
    await showScreen();
    await waitFor(() => expect(start).toHaveBeenCalledWith({ mode: "sign-in", redirectUrl }));
    expect(makeRedirectUri).toHaveBeenCalledWith({
      native: "thaistudy://auth/callback",
      path: "auth/callback",
    });
  },
);

it("switches the browser identity without replacing the current app account", async () => {
  const signOut = jest.fn().mockResolvedValue(undefined);
  jest
    .mocked(useClerk)
    .mockReturnValue({ loaded: true, session: { getToken }, signOut } as unknown as ReturnType<
      typeof useClerk
    >);
  await render(
    <QueryClientProvider client={new QueryClient()}>
      <ClerkAccountScreen mode="sign-in" />
    </QueryClientProvider>,
  );
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.useAnotherAccount") }));
  await waitFor(() => expect(signOut).toHaveBeenCalled());
  expect(exchange).not.toHaveBeenCalled();
  expect(router.replace).not.toHaveBeenCalled();
});
