import { createHash } from "node:crypto";
import { createRemoteJWKSet, customFetch, jwtVerify } from "jose";
import { env } from "../config/env.ts";
import { AppError } from "../lib/errors.ts";

export type SocialProvider = "google" | "line";
export interface SocialProfile {
  provider: SocialProvider;
  subject: string;
  displayName: string;
  email: string | null;
}

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"), {
  [customFetch]: (...args) => fetch(...args),
});
export const pkceChallenge = (verifier: string) =>
  createHash("sha256").update(verifier).digest("base64url");

export function providerConfig(provider: SocialProvider) {
  const google = provider === "google";
  const clientId = google ? env.GOOGLE_CLIENT_ID : env.LINE_CHANNEL_ID;
  const clientSecret = google ? env.GOOGLE_CLIENT_SECRET : env.LINE_CHANNEL_SECRET;
  if (!clientId || !clientSecret) throw new AppError("SOCIAL_LOGIN_NOT_CONFIGURED");
  const base = new URL(env.PUBLIC_BASE_URL);
  if (base.protocol !== "https:" && !(env.NODE_ENV !== "production" && base.protocol === "http:")) {
    throw new AppError("SOCIAL_LOGIN_NOT_CONFIGURED");
  }
  return {
    clientId,
    clientSecret,
    callback: `${base.origin}/v1/auth/social/${provider}/callback`,
    authorizeUrl: google
      ? "https://accounts.google.com/o/oauth2/v2/auth"
      : "https://access.line.me/oauth2/v2.1/authorize",
    tokenUrl: google
      ? "https://oauth2.googleapis.com/token"
      : "https://api.line.me/oauth2/v2.1/token",
  };
}

async function postForm(url: string, body: Record<string, string>) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new AppError("SOCIAL_LOGIN_FAILED");
  const value = await response.json();
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AppError("SOCIAL_LOGIN_FAILED");
  return value as Record<string, any>;
}

export async function verifyProviderIdentity(
  provider: SocialProvider,
  code: string,
  verifier: string,
  nonce: string,
): Promise<SocialProfile> {
  try {
    const config = providerConfig(provider);
    const token = await postForm(config.tokenUrl, {
      grant_type: "authorization_code",
      code,
      redirect_uri: config.callback,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code_verifier: verifier,
    });
    if (typeof token.id_token !== "string") throw new AppError("SOCIAL_LOGIN_FAILED");
    const claims =
      provider === "google"
        ? (
            await jwtVerify(token.id_token, googleKeys, {
              algorithms: ["RS256"],
              issuer: ["https://accounts.google.com", "accounts.google.com"],
              audience: config.clientId,
              requiredClaims: ["exp", "iat", "sub", "nonce"],
            })
          ).payload
        : await postForm("https://api.line.me/oauth2/v2.1/verify", {
            id_token: token.id_token,
            client_id: config.clientId,
            nonce,
          });
    const issuers =
      provider === "google"
        ? ["https://accounts.google.com", "accounts.google.com"]
        : ["https://access.line.me"];
    if (
      !issuers.includes(claims.iss) ||
      claims.aud !== config.clientId ||
      claims.nonce !== nonce ||
      typeof claims.exp !== "number" ||
      claims.exp <= Date.now() / 1000 ||
      typeof claims.sub !== "string" ||
      !claims.sub ||
      claims.sub.length > 255 ||
      (claims.azp !== undefined && claims.azp !== config.clientId)
    ) {
      throw new AppError("SOCIAL_LOGIN_FAILED");
    }
    // LINE email is optional and is not requested. Google must attest email ownership.
    const email =
      provider === "google" && claims.email_verified === true && typeof claims.email === "string"
        ? claims.email.trim().toLowerCase()
        : null;
    return {
      provider,
      subject: claims.sub,
      email,
      displayName:
        typeof claims.name === "string" ? claims.name.trim().slice(0, 60) || "นักเรียน" : "นักเรียน",
    };
  } catch {
    // Never expose provider tokens, codes, secrets or upstream error payloads.
    throw new AppError("SOCIAL_LOGIN_FAILED");
  }
}
