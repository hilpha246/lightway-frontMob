import "@/i18n";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { bootstrap } from "@/core/di/container";
import { IdentityProvider } from "@/features/identity";

// Racine de composition : construite une seule fois, partagée par toute l'application.
const container = bootstrap();

export default function RootLayout() {
  useEffect(() => {
    void container.identity.session.restore();
  }, []);

  return (
    <IdentityProvider value={container.identity}>
      <Stack screenOptions={{ headerShown: false }} />
    </IdentityProvider>
  );
}
