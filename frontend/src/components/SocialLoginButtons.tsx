import { type SocialProvider, getSocialProviders } from "@/api/endpoints/auth";
import { useAuth } from "@/auth/AuthProvider";
import { SecondaryButton } from "@/components/ui/Buttons";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { useAppTheme } from "@/theme/useAppTheme";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Keyboard, Text, View } from "react-native";

export function SocialLoginButtons({
  disabled,
  onBusyChange,
  onError,
}: {
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
  onError: (error: unknown) => void;
}) {
  const { signInSocial, isGuest } = useAuth();
  const theme = useAppTheme();
  const [providers, setProviders] = useState<Record<SocialProvider, boolean> | null>(null);
  const [active, setActive] = useState<SocialProvider | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    getSocialProviders()
      .then((result) => {
        if (mounted.current) setProviders(result);
      })
      .catch(() => {});
    return () => {
      mounted.current = false;
    };
  }, []);

  const signIn = async (provider: SocialProvider) => {
    if (busy.current || disabled) return;
    busy.current = true;
    Keyboard.dismiss();
    setActive(provider);
    onBusyChange(true);
    onError(null);
    try {
      const user = await signInSocial(provider);
      if (user) {
        haptics.success();
        router.replace("/");
      }
    } catch (error) {
      if (mounted.current) onError(error);
      haptics.error();
    } finally {
      busy.current = false;
      if (mounted.current) {
        setActive(null);
        onBusyChange(false);
      }
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {(["google", "line"] as const).map((provider) => (
        <SecondaryButton
          key={provider}
          label={i18n.t(provider === "google" ? "auth.continueGoogle" : "auth.continueLine")}
          onPress={() => signIn(provider)}
          loading={active === provider}
          disabled={disabled || providers?.[provider] === false}
          testID={`sign-in-${provider}`}
        />
      ))}
      {providers && !providers.google && !providers.line ? (
        <Text
          style={{
            color: theme.colors.onSurfaceVariant,
            textAlign: "center",
            fontSize: 13,
          }}
        >
          {i18n.t("auth.socialUnavailable")}
        </Text>
      ) : null}
      {isGuest ? (
        <Text style={{ color: theme.colors.onSurfaceVariant, textAlign: "center", fontSize: 13 }}>
          {i18n.t("auth.guestWarning")}
        </Text>
      ) : null}
    </View>
  );
}
