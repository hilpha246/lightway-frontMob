import { Stack } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View, Text } from "react-native";
import { type Profile, useIdentityUseCases, useSession } from "@/features/identity";
import { BigButton } from "@/shared/ui/BigButton";
import { FormField } from "@/shared/ui/FormField";
import { LoadingScreen, Notice, Screen } from "@/shared/ui/Screen";
import { spacing, useTheme } from "@/shared/ui/theme";

const VOLUME_STEP = 10;

export default function ProfileScreen() {
  const session = useSession();
  if (session.status !== "signedIn") return <LoadingScreen />;
  return <ProfileForm key={session.profile.name} initial={session.profile} />;
}

function ProfileForm({ initial }: { initial: Profile }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const useCases = useIdentityUseCases();
  const [name, setName] = useState(initial.name);
  const [volume, setVolume] = useState(initial.alertVolume);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const clampVolume = (value: number) => Math.min(100, Math.max(0, value));

  async function save() {
    setSubmitting(true);
    setMessage(null);
    const result = await useCases.updateProfile({ name, alertVolume: volume });
    setSubmitting(false);
    setMessage(
      result.ok
        ? { tone: "success", text: t("profile.saved") }
        : { tone: "error", text: t(`errors.${result.error.code}`) },
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: t("profile.title") }} />
      <FormField label={t("profile.name")} value={name} onChangeText={setName} autoComplete="name" />

      <View style={{ gap: spacing.sm }}>
        <Text style={{ color: theme.text, fontSize: 15, fontWeight: "600" }}>
          {t("profile.alertVolume")} : {volume}
        </Text>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          <View style={{ flex: 1 }}>
            <BigButton variant="secondary" label="−" disabled={volume === 0} onPress={() => setVolume(clampVolume(volume - VOLUME_STEP))} />
          </View>
          <View style={{ flex: 1 }}>
            <BigButton variant="secondary" label="+" disabled={volume === 100} onPress={() => setVolume(clampVolume(volume + VOLUME_STEP))} />
          </View>
        </View>
      </View>

      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      <BigButton label={t("common.save")} onPress={save} loading={submitting} disabled={name.trim().length === 0} />
    </Screen>
  );
}
