import { type SocialProvider, exchangeSocialCode, startSocialLogin } from "@/api/endpoints/auth";
import { ApiError } from "@/api/errors";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";

export const SOCIAL_RETURN_URL = "thaistudy://auth/callback";
const random = async () =>
  Array.from(await Crypto.getRandomBytesAsync(32), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
const failed = () =>
  new ApiError({
    status: 400,
    code: "SOCIAL_LOGIN_FAILED",
    message: "Sign-in failed. Please try again",
    retryable: false,
  });

// Kept only in memory: a stolen deep-link code is useless without this verifier.
export async function signInWithSocialProvider(provider: SocialProvider) {
  const verifier = await random();
  const state = await random();
  const challenge = (
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, verifier, {
      encoding: Crypto.CryptoEncoding.BASE64,
    })
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const { authorizationUrl } = await startSocialLogin(provider, challenge, state);
  const authorize = new URL(authorizationUrl);
  const expectedHost = provider === "google" ? "accounts.google.com" : "access.line.me";
  if (authorize.protocol !== "https:" || authorize.hostname !== expectedHost) throw failed();
  const result = await WebBrowser.openAuthSessionAsync(authorizationUrl, SOCIAL_RETURN_URL);
  if (result.type === "cancel" || result.type === "dismiss") return null;
  if (result.type !== "success") throw failed();
  const callback = new URL(result.url);
  if (
    `${callback.protocol}//${callback.host}${callback.pathname}` !== SOCIAL_RETURN_URL ||
    callback.searchParams.get("state") !== state
  )
    throw failed();
  if (callback.searchParams.get("error") === "cancelled") return null;
  if (callback.searchParams.has("error")) throw failed();
  const code = callback.searchParams.get("code");
  if (!code) throw failed();
  return exchangeSocialCode(code, verifier);
}
