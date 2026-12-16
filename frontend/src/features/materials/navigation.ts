import { type Href, router } from "expo-router";

/** Go back when there is history (deep links may open a screen directly), else go to `fallback`. */
export function goBackOr(fallback: Href = "/") {
  if (typeof router.canGoBack !== "function" || router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
