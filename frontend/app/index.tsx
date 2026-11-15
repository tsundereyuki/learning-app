import { useAuth } from "@/auth/AuthProvider";
import { useRouter } from "expo-router";
import { useEffect } from "react";

export default function Index() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.replace("/auth/sign-in");
      } else {
        router.replace("/(tabs)/home");
      }
    }
  }, [isLoading, isAuthenticated, router]);

  return null;
}
