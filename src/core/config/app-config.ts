import Constants from 'expo-constants';

export interface AppConfig {
  readonly gatewayUrl: string;
  readonly healthUrl: string;
  readonly defaultLanguage: 'fr' | 'en';
  readonly phase: 1 | 2 | 3;
  readonly environment: 'dev' | 'preprod' | 'production';
}

export function loadAppConfig(): AppConfig {
  const extra = Constants.expoConfig?.extra ?? {};

  const environment = (extra.environment ?? 'dev') as 'dev' | 'preprod' | 'production';
  const defaultLanguage = (extra.defaultLanguage ?? 'fr') as 'fr' | 'en';
  const phase = (extra.phase ?? 1) as 1 | 2 | 3;

  return {
    gatewayUrl: extra.gatewayUrl || 'http://localhost:3000/graphql',
    healthUrl: extra.healthUrl || 'http://localhost:3000/health',
    defaultLanguage,
    phase,
    environment,
  };
}
