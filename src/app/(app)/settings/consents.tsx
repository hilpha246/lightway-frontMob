import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch, Text, View } from "react-native";
import { type Consent, CONSENT_PURPOSES, type ConsentPurpose, useIdentityUseCases } from "@/features/identity";
import { LoadingScreen, Notice, Screen } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

export default function ConsentsScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const useCases = useIdentityUseCases();
  const [consents, setConsents] = useState<Consent[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Chargement initial : le résultat n'est appliqué que si l'écran est toujours monté.
  useEffect(() => {
    let active = true;
    void useCases.listConsents().then((result) => {
      if (!active) return;
      if (result.ok) {
        setConsents(result.value);
        setError(null);
      } else {
        setError(t(`errors.${result.error.code}`));
      }
    });
    return () => {
      active = false;
    };
  }, [useCases, t]);

  async function reload() {
    const result = await useCases.listConsents();
    if (result.ok) {
      setConsents(result.value);
    } else {
      setError(t(`errors.${result.error.code}`));
    }
  }

  async function toggle(purpose: ConsentPurpose, accepted: boolean) {
    setError(null);
    const result = await useCases.recordConsent(purpose, accepted);
    if (!result.ok) {
      setError(t(`errors.${result.error.code}`));
      return;
    }
    await reload();
  }

  if (consents === null) return <LoadingScreen />;

  return (
    <Screen>
      <Stack.Screen options={{ title: t("consents.title") }} />
      <Text style={{ color: theme.mutedText, fontSize: 16 }}>{t("consents.intro")}</Text>

      {CONSENT_PURPOSES.map((purpose) => {
        const accepted = consents.find((c) => c.purpose === purpose)?.accepted ?? false;
        return (
          <View
            key={purpose}
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: spacing.md,
              padding: spacing.md,
              borderRadius: 12,
              backgroundColor: theme.surface,
            }}
          >
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text style={{ color: theme.text, fontSize: 17, fontWeight: "600" }}>
                {t(`consents.${purpose}.label`)}
              </Text>
              <Text style={{ color: theme.mutedText, fontSize: 14 }}>{t(`consents.${purpose}.description`)}</Text>
            </View>
            <Switch
              accessibilityLabel={t(`consents.${purpose}.label`)}
              value={accepted}
              onValueChange={(value) => void toggle(purpose, value)}
            />
          </View>
        );
      })}

      {error ? <Notice>{error}</Notice> : null}
    </Screen>
  );
}
