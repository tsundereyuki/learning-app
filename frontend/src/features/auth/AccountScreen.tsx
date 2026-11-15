import { useAuth } from "@/auth/AuthProvider";
import { SocialLoginButtons } from "@/components/SocialLoginButtons";
import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { ErrorState } from "@/components/ui/ErrorState";
import i18n from "@/i18n";
import { haptics } from "@/lib/haptics";
import { useAppTheme } from "@/theme/useAppTheme";
import { useThemedStyles } from "@/theme/useThemedStyles";
import { router } from "expo-router";
import { useRef, useState } from "react";
import { Keyboard, ScrollView, Text, TextInput, type TextInputProps, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ClerkAccountScreen } from "./ClerkAccountScreen";
import { createStyles } from "./styles";

type Field = "name" | "email" | "password";
type FormValues = Record<Field, string>;
const emptyValues: FormValues = { name: "", email: "", password: "" };

export function AccountScreen({ mode }: { mode: "sign-in" | "register" }) {
  if (process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY) return <ClerkAccountScreen mode={mode} />;
  return <LegacyAccountScreen mode={mode} />;
}

export function LegacyAccountScreen({ mode }: { mode: "sign-in" | "register" }) {
  const isRegister = mode === "register";
  const theme = useAppTheme();
  const styles = useThemedStyles(createStyles, theme);
  const { signIn, register } = useAuth();
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [errors, setErrors] = useState<FormValues>(emptyValues);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const submitting = useRef(false);

  const handleSubmit = async () => {
    if (loading || submitting.current) return;
    Keyboard.dismiss();
    const invalid = i18n.t("errors.VALIDATION_ERROR");
    const nextErrors: FormValues = {
      name: isRegister && values.name.trim().length < 2 ? invalid : "",
      email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email) ? invalid : "",
      password: values.password.length < 8 ? i18n.t("auth.passwordLabel") : "",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    submitting.current = true;
    setLoading(true);
    setError(null);
    try {
      const credentials = { email: values.email.trim(), password: values.password };
      if (isRegister) await register({ ...credentials, displayName: values.name.trim() });
      else await signIn(credentials);
      haptics.success();
      router.replace("/");
    } catch (cause) {
      setError(cause);
      haptics.error();
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  const renderField = (field: Field, label: string, props: TextInputProps) => (
    <View>
      <Text style={[styles.inputLabel, { color: theme.colors.onSurface }]}>{label}</Text>
      <TextInput
        {...props}
        style={[styles.textInput, Boolean(errors[field]) && styles.textInputError]}
        placeholder={label}
        value={values[field]}
        editable={!loading}
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.onSurfaceVariant}
        onChangeText={(text) => {
          setValues((current) => ({ ...current, [field]: text }));
          setErrors((current) => ({ ...current, [field]: "" }));
        }}
      />
      {errors[field] ? <Text style={styles.errorText}>{errors[field]}</Text> : null}
    </View>
  );
  const submitLabel = i18n.t(isRegister ? "auth.registerButton" : "auth.signInButton");
  const switchLabel = i18n.t(isRegister ? "auth.signInButton" : "auth.upgradeTitle");

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.onSurface }]}>
            {i18n.t(isRegister ? "auth.registerTitle" : "auth.signInTitle")}
          </Text>
          <Text style={[styles.subtitle, { color: theme.colors.onSurfaceVariant }]}>
            {i18n.t(isRegister ? "auth.registerSubtitle" : "auth.signInSubtitle")}
          </Text>
        </View>
        <View style={styles.form}>
          {isRegister
            ? renderField("name", i18n.t("auth.nameLabel"), {
                autoCapitalize: "words",
                autoComplete: "name",
                textContentType: "name",
                returnKeyType: "next",
              })
            : null}
          {renderField("email", i18n.t("auth.emailLabel"), {
            autoCapitalize: "none",
            keyboardType: "email-address",
            autoComplete: "email",
            textContentType: "emailAddress",
            returnKeyType: "next",
          })}
          {renderField("password", i18n.t("auth.passwordLabel"), {
            secureTextEntry: true,
            autoComplete: isRegister ? "new-password" : "password",
            textContentType: isRegister ? "newPassword" : "password",
            returnKeyType: "go",
            onSubmitEditing: handleSubmit,
          })}
          {error ? <ErrorState error={error} style={{ marginTop: 8 }} /> : null}
          <PrimaryButton
            label={submitLabel}
            onPress={handleSubmit}
            loading={loading}
            style={styles.submitButton}
          />
        </View>
        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{i18n.t("common.or").toUpperCase()}</Text>
          <View style={styles.dividerLine} />
        </View>
        <SocialLoginButtons disabled={loading} onBusyChange={setLoading} onError={setError} />
        <SecondaryButton
          label={switchLabel}
          disabled={loading}
          style={styles.switchButton}
          onPress={() => router.push(isRegister ? "/auth/sign-in" : "/auth/register")}
        />
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {i18n.t(isRegister ? "auth.switchToSignIn" : "auth.switchToRegister")}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
