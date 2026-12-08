import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface BadgeProps {
  label: string;
  variant?: 'champagne' | 'success' | 'warning' | 'error' | 'info' | 'default';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'champagne',
  size = 'md',
}) => {
  const theme = useTheme();

  const getColors = () => {
    switch (variant) {
      case 'success':
        return {
          bg: theme.colors.semantic.successBackground,
          text: theme.colors.semantic.success,
          border: theme.colors.semantic.success,
        };
      case 'warning':
        return {
          bg: theme.colors.semantic.warningBackground,
          text: theme.colors.semantic.warning,
          border: theme.colors.semantic.warning,
        };
      case 'error':
        return {
          bg: theme.colors.semantic.errorBackground,
          text: theme.colors.semantic.error,
          border: theme.colors.semantic.error,
        };
      case 'info':
        return {
          bg: theme.colors.semantic.infoBackground,
          text: theme.colors.semantic.info,
          border: theme.colors.semantic.info,
        };
      case 'champagne':
        return {
          bg: theme.colors.champagneSubtle,
          text: theme.colors.champagne,
          border: theme.colors.champagne,
        };
      case 'default':
      default:
        return {
          bg: theme.colors.surfaceElevated,
          text: theme.colors.textMuted,
          border: theme.colors.borderSubtle,
        };
    }
  };

  const { bg, text, border } = getColors();

  const containerStyle: ViewStyle = {
    backgroundColor: bg,
    borderColor: border,
    borderWidth: 1,
    borderRadius: theme.radii.full,
    paddingHorizontal: size === 'sm' ? theme.spacing.sm : theme.spacing.md,
    paddingVertical: size === 'sm' ? theme.spacing.xxs : theme.spacing.xs,
    alignSelf: 'flex-start',
  };

  return (
    <View style={containerStyle}>
      <Text
        variant={size === 'sm' ? 'caption' : 'bodySm'}
        weight="semibold"
        color={text}
      >
        {label}
      </Text>
    </View>
  );
};
