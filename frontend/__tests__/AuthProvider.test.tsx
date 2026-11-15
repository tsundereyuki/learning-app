import { getMe, updateConsent, updateMe } from "@/api/endpoints/me";
import type { User } from "@/api/types";
import { AuthProvider, useAuth } from "@/auth/AuthProvider";
import { useClerk } from "@clerk/expo";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, renderHook, waitFor } from "@testing-library/react-native";
import type React from "react";

jest.mock("@/api/endpoints/me", () => ({
  getMe: jest.fn(),
  updateConsent: jest.fn(),
  updateMe: jest.fn(),
}));
jest.mock("@/api/client", () => ({ setOnUnauthenticated: jest.fn() }));
const registeredUser: User = {
  id: "local-1",
  email: "member@example.test",
  displayName: "Member",
  isGuest: false,
  preferences: { uiLanguage: "en", contentLanguage: "auto", level: "general", theme: "system" },
  consent: { aiProcessing: false, version: null, acceptedAt: null },
  createdAt: "2026-01-01T00:00:00.000Z",
};
let clerk: { loaded: boolean; session: { id: string } | null; signOut: jest.Mock };
let client: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <AuthProvider>{children}</AuthProvider>
    </QueryClientProvider>
  );
}
beforeEach(() => {
  jest.clearAllMocks();
  client = new QueryClient();
  clerk = {
    loaded: true,
    session: { id: "sess_1" },
    signOut: jest.fn().mockResolvedValue(undefined),
  };
  jest.mocked(useClerk).mockImplementation(() => clerk as unknown as ReturnType<typeof useClerk>);
  jest.mocked(getMe).mockResolvedValue(registeredUser);
});
it("restores the local profile from the Clerk session", async () => {
  const { result } = await renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.user?.id).toBe("local-1"));
  expect(result.current.isAuthenticated).toBe(true);
});
it("does not authenticate without a Clerk session", async () => {
  clerk.session = null;
  const { result } = await renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  expect(getMe).not.toHaveBeenCalled();
  expect(result.current.isAuthenticated).toBe(false);
});
it("does not restore a previous account after the session switches", async () => {
  let finish!: (user: User) => void;
  jest.mocked(getMe).mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve;
    }),
  );
  const { result, rerender } = await renderHook(useAuth, { wrapper });
  clerk.session = null;
  await rerender({});
  await act(async () => finish(registeredUser));
  expect(result.current.user).toBeNull();
});
it("signs out through Clerk and clears account caches", async () => {
  const { result } = await renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.user).toBeTruthy());
  client.setQueryData(["private"], "account data");
  await act(async () => {
    await result.current.signOut();
  });
  expect(clerk.signOut).toHaveBeenCalledTimes(1);
  expect(client.getQueryData(["private"])).toBeUndefined();
  expect(result.current.user).toBeNull();
});
it("records consent on the local profile", async () => {
  jest.mocked(updateConsent).mockResolvedValue({
    ...registeredUser,
    consent: { aiProcessing: true, version: "v1", acceptedAt: null },
  });
  const { result } = await renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.user).toBeTruthy());
  await act(async () => {
    await result.current.acceptConsent("v1");
  });
  expect(updateConsent).toHaveBeenCalledWith({ aiProcessing: true, version: "v1" });
  expect(result.current.hasConsent).toBe(true);
});
it("rolls back a rejected preference change", async () => {
  jest.mocked(updateMe).mockRejectedValue(new Error("offline"));
  const { result } = await renderHook(useAuth, { wrapper });
  await waitFor(() => expect(result.current.user).toBeTruthy());
  await act(async () => {
    await expect(result.current.updateUserPreferences({ theme: "dark" })).rejects.toThrow(
      "offline",
    );
  });
  expect(result.current.user?.preferences.theme).toBe("system");
});
it("requires the provider", async () => {
  function Consumer() {
    useAuth();
    return null;
  }
  await expect(render(<Consumer />)).rejects.toThrow("useAuth must be used within an AuthProvider");
});

it.each(["sign-in", "consent", "preferences"] as const)(
  "does not restore a departed account after a pending %s request",
  async (operation) => {
    const { result, rerender } = await renderHook(useAuth, { wrapper });
    await waitFor(() => expect(result.current.user).toBeTruthy());
    let finish!: (user: User) => void;
    const response = new Promise<User>((resolve) => {
      finish = resolve;
    });
    let pending!: Promise<unknown>;
    await act(async () => {
      if (operation === "sign-in") {
        jest.mocked(getMe).mockReturnValueOnce(response);
        pending = result.current.signInClerk().catch((error) => error);
      } else if (operation === "consent") {
        jest.mocked(updateConsent).mockReturnValueOnce(response);
        pending = result.current.acceptConsent("v1").catch((error) => error);
      } else {
        jest.mocked(updateMe).mockReturnValueOnce(response);
        pending = result.current.updateUserPreferences({ theme: "dark" }).catch((error) => error);
      }
    });
    clerk.session = null;
    await rerender({});
    await act(async () => {
      finish(registeredUser);
      await pending;
    });
    expect(result.current.user).toBeNull();
  },
);
