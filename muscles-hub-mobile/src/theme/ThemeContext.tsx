import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { AccessibilityInfo, I18nManager } from 'react-native';
import { colors, spacing, radii, typography, shadows } from './tokens';
import { Theme } from './types';

interface ThemeContextValue {
  theme: Theme;
  isRTL: boolean;
  reducedMotion: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [isRTL, setIsRTL] = useState<boolean>(I18nManager.isRTL);

  useEffect(() => {
    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) setReducedMotion(enabled);
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        setReducedMotion(enabled);
      }
    );

    return () => {
      isMounted = false;
      subscription?.remove();
    };
  }, []);

  const theme: Theme = useMemo(
    () => ({
      colors,
      spacing,
      radii,
      typography,
      shadows,
      isRTL,
      reducedMotion,
    }),
    [isRTL, reducedMotion]
  );

  return (
    <ThemeContext.Provider value={{ theme, isRTL, reducedMotion }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = (): Theme => {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      colors,
      spacing,
      radii,
      typography,
      shadows,
      isRTL: I18nManager.isRTL,
      reducedMotion: false,
    };
  }
  return context.theme;
};
