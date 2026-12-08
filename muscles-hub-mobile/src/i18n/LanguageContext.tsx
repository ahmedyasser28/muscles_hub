import React, { createContext, useContext, useState, useEffect } from 'react';
import { I18nManager } from 'react-native';
import i18n, { SupportedLanguage, isLanguageRTL } from './index';

interface LanguageContextType {
  currentLanguage: SupportedLanguage;
  isRTL: boolean;
  setLanguage: (lang: SupportedLanguage) => Promise<void>;
  toggleLanguage: () => Promise<void>;
}

const LanguageContext = createContext<LanguageContextType | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguageState] = useState<SupportedLanguage>(
    (i18n.language as SupportedLanguage) || (I18nManager.isRTL ? 'ar' : 'en')
  );

  const isRTL = isLanguageRTL(currentLanguage);

  const setLanguage = async (lang: SupportedLanguage) => {
    await i18n.changeLanguage(lang);
    setCurrentLanguageState(lang);
    const rtlNeeded = isLanguageRTL(lang);
    if (I18nManager.isRTL !== rtlNeeded) {
      I18nManager.allowRTL(rtlNeeded);
      I18nManager.forceRTL(rtlNeeded);
    }
  };

  const toggleLanguage = async () => {
    const nextLang: SupportedLanguage = currentLanguage === 'en' ? 'ar' : 'en';
    await setLanguage(nextLang);
  };

  useEffect(() => {
    const handleLanguageChange = (lng: string) => {
      if (lng === 'en' || lng === 'ar') {
        setCurrentLanguageState(lng);
      }
    };
    i18n.on('languageChanged', handleLanguageChange);
    return () => {
      i18n.off('languageChanged', handleLanguageChange);
    };
  }, []);

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        isRTL,
        setLanguage,
        toggleLanguage,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    return {
      currentLanguage: (i18n.language as SupportedLanguage) || 'en',
      isRTL: isLanguageRTL(i18n.language || 'en'),
      setLanguage: async () => {},
      toggleLanguage: async () => {},
    };
  }
  return context;
};
