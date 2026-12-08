import React from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../theme';
import { Text } from '../components/common/Text';
import { BottomNavigationBarProps } from './types';

export const BottomNavigationBar: React.FC<BottomNavigationBarProps> = ({
  tabs,
  activeTab,
  onSelectTab,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceMain,
          borderTopColor: theme.colors.borderSubtle,
          paddingBottom: bottomPadding,
          flexDirection: theme.isRTL ? 'row-reverse' : 'row',
        },
      ]}
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const activeColor = theme.colors.champagne;
        const inactiveColor = theme.colors.textMuted;
        const iconColor = isActive ? activeColor : inactiveColor;

        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => onSelectTab(tab.key)}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
            style={styles.tabButton}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={t(tab.titleKey)}
          >
            <View style={styles.iconContainer}>
              {tab.icon({ color: iconColor, size: 22 })}
              {tab.badge !== undefined && (
                <View
                  style={[
                    styles.badge,
                    {
                      backgroundColor: theme.colors.semantic.error,
                      right: theme.isRTL ? undefined : -8,
                      left: theme.isRTL ? -8 : undefined,
                    },
                  ]}
                >
                  <Text variant="caption" weight="bold" color="#FFFFFF">
                    {tab.badge}
                  </Text>
                </View>
              )}
            </View>

            <Text
              variant="caption"
              weight={isActive ? 'semibold' : 'regular'}
              color={isActive ? activeColor : inactiveColor}
              style={[
                styles.tabLabel,
                isActive && {
                  textShadowColor: 'rgba(214, 168, 95, 0.4)',
                  textShadowOffset: { width: 0, height: 1 },
                  textShadowRadius: 4,
                },
              ]}
              numberOfLines={1}
            >
              {t(tab.titleKey)}
            </Text>

            <View
              style={[
                styles.activeIndicator,
                {
                  backgroundColor: theme.colors.champagne,
                  opacity: isActive ? 1 : 0,
                },
              ]}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 70,
    borderTopWidth: 1,
    paddingTop: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  iconContainer: {
    position: 'relative',
    height: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    marginTop: 4,
    fontSize: 11,
  },
  activeIndicator: {
    position: 'absolute',
    top: -8,
    width: 24,
    height: 3,
    borderRadius: 2,
  },
  badge: {
    position: 'absolute',
    top: -4,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
