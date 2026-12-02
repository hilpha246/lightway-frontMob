import { Redirect, Stack } from "expo-router";
import { useSession } from "@/features/identity";
import { LoadingScreen } from "@/shared/ui/Screen";

/** Écrans publics : un conducteur déjà connecté est renvoyé à l'accueil. */
export default function AuthLayout() {
  const session = useSession();
  if (session.status === "loading") return <LoadingScreen />;
  if (session.status === "signedIn") return <Redirect href="/" />;
  // Les pages publiques dessinent leur propre en-tête (AuthScreen).
  return <Stack screenOptions={{ headerShown: false }} />;
}
