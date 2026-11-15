import { apiClient } from "../client";
import { ApiError } from "../errors";
import type { AuthResponse, AuthTokens } from "../types";

export type SocialProvider = "google" | "line";
export async function getClerkAvailability(): Promise<{ enabled: boolean }> {
  try {
    return (await apiClient.get("/auth/clerk/config")).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { enabled: false };
    throw error;
  }
}

export async function exchangeClerkSession(token: string): Promise<AuthResponse> {
  return (await apiClient.post<AuthResponse>("/auth/clerk/exchange", { token })).data;
}
export async function getSocialProviders(): Promise<Record<SocialProvider, boolean>> {
  return (await apiClient.get("/auth/social/providers")).data;
}
export async function startSocialLogin(
  provider: SocialProvider,
  codeChallenge: string,
  state: string,
) {
  return (
    await apiClient.post<{ authorizationUrl: string }>(`/auth/social/${provider}/start`, {
      codeChallenge,
      state,
    })
  ).data;
}
export async function exchangeSocialCode(
  code: string,
  codeVerifier: string,
): Promise<AuthResponse> {
  return (await apiClient.post<AuthResponse>("/auth/social/exchange", { code, codeVerifier })).data;
}

export async function createGuestSession(): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>("/auth/guest", {});
  return response.data;
}

export async function registerAccount(params: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>("/auth/register", params);
  return response.data;
}

export async function loginAccount(params: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const response = await apiClient.post<AuthResponse>("/auth/login", params);
  return response.data;
}

export async function refreshTokens(refreshToken: string): Promise<{ tokens: AuthTokens }> {
  const response = await apiClient.post<{ tokens: AuthTokens }>("/auth/refresh", {
    refreshToken,
  });
  return response.data;
}

export async function logoutAccount(refreshToken: string): Promise<void> {
  await apiClient.post("/auth/logout", { refreshToken });
}
