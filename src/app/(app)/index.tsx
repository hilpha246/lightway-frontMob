import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppLogo, CityRoad } from "@/shared/ui/Brand";
import { spacing, useTheme } from "@/shared/ui/theme";

/** Accueil : logo centré, ville et route en bas (maquette). La carte arrive plus tard. */
export default function HomeScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("home.settings")}
        onPress={() => router.push("/settings")}
        style={[styles.settings, { top: insets.top + spacing.sm, backgroundColor: theme.surface }]}
      >
        <Ionicons name="settings-outline" size={22} color={theme.primary} />
      </Pressable>

      <View style={styles.center}>
        <AppLogo size={150} />
        <Text style={[styles.hint, { color: theme.mutedText }]}>{t("home.map")}</Text>
      </View>

      <CityRoad />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, overflow: "hidden" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, paddingBottom: 200 },
  hint: { fontSize: 14 },
  settings: {
    position: "absolute",
    right: spacing.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
});
