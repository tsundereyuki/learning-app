import { exchangeSocialCode, startSocialLogin } from "@/api/endpoints/auth";
import { signInWithSocialProvider } from "@/auth/socialLogin";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";

jest.mock("@/api/endpoints/auth", () => ({
  startSocialLogin: jest.fn(),
  exchangeSocialCode: jest.fn(),
}));
jest.mock("expo-crypto", () => ({
  getRandomBytesAsync: jest.fn(),
  digestStringAsync: jest.fn(),
  CryptoDigestAlgorithm: { SHA256: "SHA-256" },
  CryptoEncoding: { BASE64: "base64" },
}));
jest.mock("expo-web-browser", () => ({ openAuthSessionAsync: jest.fn() }));

const state = "02".repeat(32);
const verifier = "01".repeat(32);
const start = jest.mocked(startSocialLogin);
const exchange = jest.mocked(exchangeSocialCode);
const browser = jest.mocked(WebBrowser.openAuthSessionAsync);

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(Crypto.getRandomBytesAsync)
    .mockResolvedValueOnce(new Uint8Array(32).fill(1))
    .mockResolvedValueOnce(new Uint8Array(32).fill(2));
  jest.mocked(Crypto.digestStringAsync).mockResolvedValue("abc+/==");
  start.mockResolvedValue({
    authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth?state=provider-state",
  });
  browser.mockResolvedValue({
    type: "success",
    url: `thaistudy://auth/callback?state=${state}&code=single-use-code`,
  });
  exchange.mockResolvedValue({ user: { id: "social-user" }, tokens: {} } as any);
});

it("uses an independent verifier, validates the return state and exchanges the one-time code", async () => {
  expect((await signInWithSocialProvider("google"))?.user.id).toBe("social-user");
  expect(start).toHaveBeenCalledWith("google", "abc-_", state);
  expect(browser).toHaveBeenCalledWith(
    expect.stringContaining("accounts.google.com"),
    "thaistudy://auth/callback",
  );
  expect(exchange).toHaveBeenCalledWith("single-use-code", verifier);
});

it("uses LINE's browser authorization endpoint", async () => {
  start.mockResolvedValue({ authorizationUrl: "https://access.line.me/oauth2/v2.1/authorize" });
  await signInWithSocialProvider("line");
  expect(start).toHaveBeenCalledWith("line", expect.any(String), state);
});

it.each(["cancel", "dismiss"] as const)(
  "leaves the existing session untouched when the browser returns %s",
  async (type) => {
    browser.mockResolvedValue({ type } as WebBrowser.WebBrowserAuthSessionResult);
    expect(await signInWithSocialProvider("google")).toBeNull();
    expect(exchange).not.toHaveBeenCalled();
  },
);

it.each([
  "thaistudy://auth/callback?state=wrong&code=stolen",
  `https://attacker.test/auth/callback?state=${state}&code=stolen`,
  `thaistudy://auth/callback?state=${state}&error=SOCIAL_LOGIN_FAILED`,
  `thaistudy://auth/callback?state=${state}`,
])("rejects invalid callback %s without exchanging tokens", async (url) => {
  browser.mockResolvedValue({ type: "success", url });
  await expect(signInWithSocialProvider("google")).rejects.toMatchObject({
    code: "SOCIAL_LOGIN_FAILED",
  });
  expect(exchange).not.toHaveBeenCalled();
});

it("handles provider consent cancellation without an error", async () => {
  browser.mockResolvedValue({
    type: "success",
    url: `thaistudy://auth/callback?state=${state}&error=cancelled`,
  });
  expect(await signInWithSocialProvider("google")).toBeNull();
});

it("refuses a foreign authorization host", async () => {
  start.mockResolvedValue({ authorizationUrl: "https://attacker.test/login" });
  await expect(signInWithSocialProvider("google")).rejects.toMatchObject({
    code: "SOCIAL_LOGIN_FAILED",
  });
  expect(browser).not.toHaveBeenCalled();
});
