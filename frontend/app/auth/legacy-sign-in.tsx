import { Redirect } from "expo-router";

export default function LegacySignIn() {
  return <Redirect href="/auth/sign-in" />;
}
