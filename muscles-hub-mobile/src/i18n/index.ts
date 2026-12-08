import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { I18nManager } from 'react-native';
import en from './locales/en.json';
import ar from './locales/ar.json';

export const resources = {
  en: { translation: en },
  ar: { translation: ar },
} as const;

export type SupportedLanguage = 'en' | 'ar';

export const isLanguageRTL = (lang: string): boolean => {
  return lang === 'ar';
};

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: I18nManager.isRTL ? 'ar' : 'en',
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false,
      },
      react: {
        useSuspense: false,
      },
    });
}

export default i18n;
