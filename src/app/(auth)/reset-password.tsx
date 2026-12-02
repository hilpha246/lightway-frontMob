import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useTranslation } from "react-i18next";
import { useIdentityUseCases } from "@/features/identity";
import { AuthScreen } from "@/shared/ui/AuthScreen";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { Notice } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

export default function ResetPasswordScreen() {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();
  // Le code peut arriver par le lien de l'email ; sinon il est saisi à la main.
  const params = useLocalSearchParams<{ token?: string }>();
  const [token, setToken] = useState(params.token ?? "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (password !== confirmation) {
      setError(t("errors.PASSWORDS_MISMATCH"));
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await useCases.resetPassword({ token, newPassword: password });
    setSubmitting(false);
    if (result.ok) setDone(true);
    else setError(t(`errors.${result.error.code}`));
  }

  return (
    <AuthScreen
      showBack
      icon="shield-checkmark-outline"
      title={t("auth.reset.title")}
      subtitle={done ? t("auth.reset.done") : t("auth.reset.subtitle")}
    >
      {done ? (
        <BigButton label={t("auth.login.submit")} onPress={() => router.replace("/login")} />
      ) : (
        <>
          <View style={{ gap: spacing.sm }}>
            <FormField icon="shield-outline" label={t("auth.reset.token")} value={token} onChangeText={setToken} />
            <FormField
              icon="lock-closed-outline"
              label={t("fields.newPassword")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              textContentType="newPassword"
            />
            <FormField
              icon="lock-closed-outline"
              label={t("auth.reset.confirm")}
              value={confirmation}
              onChangeText={setConfirmation}
              secureTextEntry
              textContentType="newPassword"
            />
          </View>
          {error ? <Notice>{error}</Notice> : null}
          <BigButton
            label={t("auth.reset.submit")}
            onPress={submit}
            loading={submitting}
            disabled={!token || !password || !confirmation}
          />
        </>
      )}
    </AuthScreen>
  );
}
