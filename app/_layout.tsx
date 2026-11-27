import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { loadAppConfig } from '../src/core/config/app-config';
import { createContainer, AppContainer } from '../src/core/di/container';
import { ContainerProvider } from '../src/core/di/container-context';
import { ErrorBoundary } from '../src/core/errors/error-boundary';
import { installGlobalErrorHandlers } from '../src/core/errors/global-handlers';
import { applyDatabaseMigrations } from '../src/core/database/migrate';
import { ToastHost } from '../src/core/notifications/toast-host';
import { registerSyncEngineForBackground } from '../src/core/sync/background-sync-task';
import { colors } from '../src/ui/theme';

export default function RootLayout() {
  const [container, setContainer] = useState<AppContainer | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function initApp() {
      try {
        const config = loadAppConfig();
        const appContainer = await createContainer(config);

        // Installer les gestionnaires d'erreurs globaux
        installGlobalErrorHandlers({
          errorMapper: appContainer.errorMapper,
          errorReporter: appContainer.errorReporter,
          notifier: appContainer.notifier,
        });

        // Appliquer les migrations de la base locale
        await applyDatabaseMigrations(appContainer.databaseClient.expoDb);

        // Enregistrer la tâche de synchronisation en tâche de fond
        registerSyncEngineForBackground(appContainer.syncEngine);

        // Restaurer la session existante
        await appContainer.sessionManager.restore();

        if (isMounted) {
          setContainer(appContainer);
          setIsInitializing(false);
        }
      } catch (err) {
        console.error('Initialization error:', err);
        if (isMounted) {
          setIsInitializing(false);
        }
      }
    }

    initApp();

    return () => {
      isMounted = false;
    };
  }, []);

  if (isInitializing || !container) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ErrorBoundary errorMapper={container.errorMapper} errorReporter={container.errorReporter}>
      <ContainerProvider container={container}>
        <AppNavigator container={container} />
        <ToastHost />
      </ContainerProvider>
    </ErrorBoundary>
  );
}

function AppNavigator({ container }: { container: AppContainer }) {
  const segments = useSegments();
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return container.sessionManager.getSession() !== null;
  });

  useEffect(() => {
    const unsubscribe = container.sessionManager.subscribe((session) => {
      setIsAuthenticated(session !== null);
    });
    return unsubscribe;
  }, [container.sessionManager]);

  useEffect(() => {
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Rediriger vers l'écran de connexion si non authentifié
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Rediriger vers les onglets principaux si déjà connecté
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, segments, router]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="+not-found" options={{ title: 'Page introuvable' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
});
