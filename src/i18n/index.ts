import * as Localization from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en.json";
import fr from "./fr.json";

const deviceLanguage = Localization.getLocales()[0]?.languageCode === "en" ? "en" : "fr";

// eslint-disable-next-line import/no-named-as-default-member
void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: deviceLanguage,
  fallbackLng: "fr",
  interpolation: { escapeValue: false },
});

export default i18n;
