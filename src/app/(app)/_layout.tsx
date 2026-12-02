import { Redirect, Stack } from "expo-router";
import { useSession } from "@/features/identity";
import { LoadingScreen } from "@/shared/ui/Screen";
import { useTheme } from "@/shared/ui/theme";

/** Espace protégé : sans session, le conducteur est envoyé vers la connexion. */
export default function AppLayout() {
  const session = useSession();
  const theme = useTheme();
  if (session.status === "loading") return <LoadingScreen />;
  if (session.status === "signedOut") return <Redirect href="/login" />;
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: theme.primary },
        headerTintColor: theme.onPrimary,
        headerTitleStyle: { fontWeight: "700" },
      }}
    />
  );
}
