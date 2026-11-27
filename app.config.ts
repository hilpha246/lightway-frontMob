import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'lightway-mobile',
  slug: 'lightway-mobile',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'lightway',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'cm.lightway.driver',
  },
  android: {
    package: 'cm.lightway.driver',
    adaptiveIcon: {
      backgroundColor: '#1E293B',
      foregroundImage: './assets/images/android-icon-foreground.png',
      backgroundImage: './assets/images/android-icon-background.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    'expo-localization',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          "LightWay a besoin de votre position pour le guidage routier et l'alerte sur les zones à risques.",
      },
    ],
  ],
  extra: {
    gatewayUrl: process.env.EXPO_PUBLIC_GATEWAY_URL ?? 'http://localhost:3000/graphql',
    healthUrl: process.env.EXPO_PUBLIC_HEALTH_URL ?? 'http://localhost:3000/health',
    defaultLanguage: 'fr',
    phase: 1,
    environment: (process.env.APP_ENV as 'dev' | 'preprod' | 'production') ?? 'dev',
  },
});
