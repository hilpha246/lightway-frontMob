import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useIdentityUseCases } from "@/features/identity";
import { AuthScreen } from "@/shared/ui/AuthScreen";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { Notice } from "@/shared/ui/Screen";

export default function ForgotPasswordScreen() {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    setSubmitting(true);
    setError(null);
    const result = await useCases.requestPasswordReset(email);
    setSubmitting(false);
    if (result.ok) setSent(true);
    else setError(t(`errors.${result.error.code}`));
  }

  return (
    <AuthScreen
      showBack
      icon="mail-outline"
      title={t("auth.forgot.title")}
      subtitle={sent ? t("auth.forgot.sent") : t("auth.forgot.subtitle")}
    >
      {sent ? (
        <BigButton label={t("auth.forgot.enterCode")} onPress={() => router.push("/reset-password")} />
      ) : (
        <>
          <FormField
            icon="mail-outline"
            label={t("fields.email")}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
          />
          {error ? <Notice>{error}</Notice> : null}
          <BigButton label={t("auth.forgot.submit")} onPress={submit} loading={submitting} disabled={!email} />
        </>
      )}
    </AuthScreen>
  );
}
