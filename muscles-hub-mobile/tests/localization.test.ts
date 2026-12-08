import en from '../src/i18n/locales/en.json';
import ar from '../src/i18n/locales/ar.json';
import { isLanguageRTL } from '../src/i18n';

describe('Localization & RTL Foundation', () => {
  it('correctly identifies RTL for Arabic and LTR for English', () => {
    expect(isLanguageRTL('ar')).toBe(true);
    expect(isLanguageRTL('en')).toBe(false);
  });

  it('contains matching keys between English and Arabic translations', () => {
    const enCommonKeys = Object.keys(en.common).sort();
    const arCommonKeys = Object.keys(ar.common).sort();
    expect(enCommonKeys).toEqual(arCommonKeys);

    const enNavKeys = Object.keys(en.navigation).sort();
    const arNavKeys = Object.keys(ar.navigation).sort();
    expect(enNavKeys).toEqual(arNavKeys);

    const enFoundationKeys = Object.keys(en.foundation).sort();
    const arFoundationKeys = Object.keys(ar.foundation).sort();
    expect(enFoundationKeys).toEqual(arFoundationKeys);
  });

  it('provides localized branding in English and Arabic', () => {
    expect(en.common.appName).toBe('Muscles Hub');
    expect(ar.common.appName).toBe('مسلز هب');
  });

  it('provides navigation tab translations in English and Arabic', () => {
    expect(en.navigation.home).toBe('Home');
    expect(ar.navigation.home).toBe('الرئيسية');
    expect(en.navigation.settings).toBe('Settings');
    expect(ar.navigation.settings).toBe('الإعدادات');
  });
});
