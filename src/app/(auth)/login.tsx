import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { useIdentityUseCases } from "@/features/identity";
import { AppLogo } from "@/shared/ui/Brand";
import { AuthScreen } from "@/shared/ui/AuthScreen";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { Notice } from "@/shared/ui/Screen";
import { TextLink } from "@/shared/ui/TextLink";
import { spacing, useTheme } from "@/shared/ui/theme";

export default function LoginScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const useCases = useIdentityUseCases();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const result = await useCases.signIn({ email, password });
    setSubmitting(false);
    // En cas de succès, le garde de (auth)/_layout redirige vers l'accueil.
    if (!result.ok) setError(t(`errors.${result.error.code}`));
  }

  return (
    <AuthScreen>
      <View style={{ alignItems: "center", gap: spacing.sm, paddingTop: spacing.lg }}>
        <AppLogo size={120} />
        <Text style={{ color: theme.mutedText, fontSize: 15 }}>{t("auth.login.tagline")}</Text>
      </View>

      <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
        <FormField
          icon="mail-outline"
          label={t("fields.email")}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <FormField
          icon="lock-closed-outline"
          label={t("fields.password")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textContentType="password"
        />
      </View>

      {error ? <Notice>{error}</Notice> : null}

      <BigButton
        label={t("auth.login.submit")}
        onPress={submit}
        loading={submitting}
        disabled={email.length === 0 || password.length === 0}
      />
      <Text style={{ color: theme.mutedText, textAlign: "center" }}>{t("auth.login.or")}</Text>
      <BigButton variant="secondary" label={t("auth.login.register")} onPress={() => router.push("/register")} />
      <TextLink label={t("auth.login.forgot")} onPress={() => router.push("/forgot-password")} />
    </AuthScreen>
  );
}
