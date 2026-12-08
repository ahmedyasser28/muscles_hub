import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet, TextStyle } from 'react-native';
import { useTheme } from '../../theme';

export interface AppTextProps extends RNTextProps {
  variant?: 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'bodySm' | 'caption' | 'muted';
  color?: string;
  weight?: 'regular' | 'medium' | 'semibold' | 'bold';
  align?: 'auto' | 'left' | 'right' | 'center' | 'justify';
}

export const Text: React.FC<AppTextProps> = ({
  variant = 'body',
  color,
  weight,
  align,
  style,
  children,
  ...rest
}) => {
  const theme = useTheme();

  const getVariantStyle = (): TextStyle => {
    switch (variant) {
      case 'display':
        return {
          fontSize: theme.typography.fontSizes.display,
          lineHeight: theme.typography.lineHeights.display,
          fontWeight: '700',
          color: theme.colors.textPrimary,
        };
      case 'h1':
        return {
          fontSize: theme.typography.fontSizes.xxxl,
          lineHeight: theme.typography.lineHeights.xxxl,
          fontWeight: '700',
          color: theme.colors.textPrimary,
        };
      case 'h2':
        return {
          fontSize: theme.typography.fontSizes.xxl,
          lineHeight: theme.typography.lineHeights.xxl,
          fontWeight: '600',
          color: theme.colors.textPrimary,
        };
      case 'h3':
        return {
          fontSize: theme.typography.fontSizes.xl,
          lineHeight: theme.typography.lineHeights.xl,
          fontWeight: '600',
          color: theme.colors.textPrimary,
        };
      case 'bodySm':
        return {
          fontSize: theme.typography.fontSizes.sm,
          lineHeight: theme.typography.lineHeights.sm,
          fontWeight: '400',
          color: theme.colors.textPrimary,
        };
      case 'caption':
        return {
          fontSize: theme.typography.fontSizes.xs,
          lineHeight: theme.typography.lineHeights.xs,
          fontWeight: '400',
          color: theme.colors.textMuted,
        };
      case 'muted':
        return {
          fontSize: theme.typography.fontSizes.sm,
          lineHeight: theme.typography.lineHeights.sm,
          fontWeight: '400',
          color: theme.colors.textMuted,
        };
      case 'body':
      default:
        return {
          fontSize: theme.typography.fontSizes.md,
          lineHeight: theme.typography.lineHeights.md,
          fontWeight: '400',
          color: theme.colors.textPrimary,
        };
    }
  };

  const textAlignStyle: TextStyle = {
    textAlign: align || (theme.isRTL ? 'right' : 'left'),
  };

  const explicitStyles: TextStyle = {
    ...(color ? { color } : {}),
    ...(weight ? { fontWeight: theme.typography.fontWeights[weight] } : {}),
  };

  return (
    <RNText
      style={[styles.base, getVariantStyle(), textAlignStyle, explicitStyles, style]}
      {...rest}
    >
      {children}
    </RNText>
  );
};

const styles = StyleSheet.create({
  base: {
    letterSpacing: 0.2,
  },
});
