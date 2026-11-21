import { redirectSystemPath } from "../../app/+native-intent";

describe("redirectSystemPath", () => {
  it.each([
    "clerk://cc.rynni.studyapp.hosted-callback?state=test&rotating_token_nonce=test",
    "clerk://cc.rynni.studyapp.hosted-callback/",
    "cc.rynni.studyapp://callback?state=test&created_session_id=test",
  ])("routes the native Clerk callback without consuming its credentials: %s", (path) => {
    expect(redirectSystemPath({ path, initial: false })).toBe("/auth/callback");
  });

  it.each([
    "clerk://another.app.hosted-callback?state=test",
    "clerk://cc.rynni.studyapp.hosted-callback.example.com",
    "clerk://cc.rynni.studyapp.hosted-callback/unexpected",
    "cc.rynni.studyapp://another-route",
  ])("does not treat another app or route as our callback: %s", (path) => {
    expect(redirectSystemPath({ path, initial: true })).toBe(path);
  });

  it("normalizes the raw Expo Go separator", () => {
    expect(redirectSystemPath({ path: "/--/", initial: true })).toBe("/");
  });
  it("maps the Expo Go root separator to the app root", () => {
    expect(
      redirectSystemPath({
        path: "exp://192.168.1.39:8081/--/",
        initial: true,
      }),
    ).toBe("/");
  });

  it("preserves an app path after the Expo Go separator", () => {
    expect(
      redirectSystemPath({
        path: "exp://192.168.1.39:8081/--/library?filter=saved",
        initial: true,
      }),
    ).toBe("/library?filter=saved");
  });

  it("leaves ordinary deep links unchanged", () => {
    expect(redirectSystemPath({ path: "thaistudy://material/123", initial: true })).toBe(
      "thaistudy://material/123",
    );
  });
});
