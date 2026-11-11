import type { AuthTokens } from "@/api/types";
import { tokenStore } from "./tokenStore";

/** Keep refresh rotation and all sign-in methods on the same storage path. */
export async function persistAuthTokens(tokens: AuthTokens): Promise<void> {
  tokenStore.setAccessToken(tokens.accessToken, tokens.accessTokenExpiresAt);
  await tokenStore.setRefreshToken(tokens.refreshToken);
}
