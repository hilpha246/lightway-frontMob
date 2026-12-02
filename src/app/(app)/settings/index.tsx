import { router, Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { useIdentityUseCases } from "@/features/identity";
import { MenuRow } from "@/shared/ui/MenuRow";
import { Screen } from "@/shared/ui/Screen";
import { spacing } from "@/shared/ui/theme";

export default function SettingsScreen() {
  const { t } = useTranslation();
  const useCases = useIdentityUseCases();

  return (
    <Screen>
      <Stack.Screen options={{ title: t("settings.title") }} />
      <View style={{ gap: spacing.sm }}>
        <MenuRow icon="person-outline" label={t("settings.profile")} onPress={() => router.push("/settings/profile")} />
        <MenuRow icon="shield-checkmark-outline" label={t("settings.consents")} onPress={() => router.push("/settings/consents")} />
      </View>
      {/* Le garde de (app)/_layout ramène à la connexion dès que la session est fermée. */}
      <MenuRow icon="log-out-outline" label={t("common.logout")} tone="danger" onPress={() => void useCases.signOut()} />
    </Screen>
  );
}
