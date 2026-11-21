/**
 * Normalize Expo Go launch URLs before Expo Router builds navigation state.
 * Some Expo Go/runtime combinations do not identify themselves early enough
 * for the router to strip its `/--/` transport separator automatically.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (path === "/--" || path === "/--/") return "/";
    if (path.startsWith("clerk:") || path.startsWith("cc.rynni.studyapp:")) {
      const callback = new URL(path);
      if (
        ((callback.protocol === "clerk:" &&
          callback.host === "cc.rynni.studyapp.hosted-callback") ||
          (callback.protocol === "cc.rynni.studyapp:" && callback.host === "callback")) &&
        (callback.pathname === "" || callback.pathname === "/")
      ) {
        // Clerk's browser listener handles the original URL and verifies its PKCE/state.
        return "/auth/callback";
      }
    }
    const expoGoMatch = path.match(/^exps?:\/\/[^/]+\/--\/?(.*)$/);
    if (!expoGoMatch) return path;

    const appPath = expoGoMatch[1];
    return appPath ? `/${appPath}` : "/";
  } catch {
    return "/";
  }
}
