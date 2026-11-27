import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';
import fr from './locales/fr.json';
import en from './locales/en.json';
import { KeyValueStore } from '../storage/key-value-store';

export const LOCALE_STORAGE_KEY = 'user.selected_locale';

export const resources = {
  fr: { translation: fr },
  en: { translation: en },
} as const;

export type SupportedLocale = 'fr' | 'en';

export function resolveDeviceLocale(): SupportedLocale {
  const locales = Localization.getLocales();
  const primaryLang = locales[0]?.languageCode?.toLowerCase();
  if (primaryLang === 'en') {
    return 'en';
  }
  return 'fr';
}

export async function initI18n(storage?: KeyValueStore): Promise<void> {
  let initialLanguage: SupportedLocale = 'fr';

  if (storage) {
    const saved = await storage.get(LOCALE_STORAGE_KEY);
    if (saved === 'fr' || saved === 'en') {
      initialLanguage = saved;
    } else {
      initialLanguage = resolveDeviceLocale();
    }
  } else {
    initialLanguage = resolveDeviceLocale();
  }

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources,
      lng: initialLanguage,
      fallbackLng: 'fr',
      interpolation: {
        escapeValue: false,
      },
    });
  } else {
    await i18n.changeLanguage(initialLanguage);
  }
}

export async function changeAppLanguage(
  lang: SupportedLocale,
  storage?: KeyValueStore,
): Promise<void> {
  await i18n.changeLanguage(lang);
  if (storage) {
    await storage.set(LOCALE_STORAGE_KEY, lang);
  }
}

export default i18n;
