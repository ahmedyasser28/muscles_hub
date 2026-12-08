import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { ChevronLeft, ChevronRight, Globe } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { Text } from './Text';

export interface HeaderProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  onBack?: () => void;
  showLanguageToggle?: boolean;
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  subtitle,
  showBack = false,
  onBack,
  showLanguageToggle = true,
  rightAction,
}) => {
  const theme = useTheme();
  const { currentLanguage, toggleLanguage, isRTL } = useLanguage();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background,
          borderBottomColor: theme.colors.borderSubtle,
          flexDirection: isRTL ? 'row-reverse' : 'row',
        },
      ]}
    >
      <View style={[styles.leftContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {showBack && (
          <TouchableOpacity
            onPress={onBack}
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            {isRTL ? (
              <ChevronRight color={theme.colors.textPrimary} size={24} />
            ) : (
              <ChevronLeft color={theme.colors.textPrimary} size={24} />
            )}
          </TouchableOpacity>
        )}
        <View style={styles.titleWrapper}>
          {title && (
            <Text
              variant="h3"
              weight="bold"
              color={theme.colors.textPrimary}
              numberOfLines={1}
            >
              {title}
            </Text>
          )}
          {subtitle && (
            <Text
              variant="caption"
              color={theme.colors.champagne}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          )}
        </View>
      </View>

      <View style={[styles.rightContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        {showLanguageToggle && (
          <TouchableOpacity
            onPress={toggleLanguage}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={[
              styles.langPill,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Switch language"
          >
            <Globe color={theme.colors.champagne} size={16} />
            <Text
              variant="caption"
              weight="semibold"
              color={theme.colors.champagne}
              style={{ marginHorizontal: 4 }}
            >
              {currentLanguage === 'en' ? 'AR' : 'EN'}
            </Text>
          </TouchableOpacity>
        )}
        {rightAction}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 60,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  leftContainer: {
    flex: 1,
    alignItems: 'center',
  },
  titleWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  iconButton: {
    padding: 8,
    marginRight: 6,
  },
  rightContainer: {
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
});
