import React from 'react';
import { View, StyleSheet, ViewProps, ViewStyle } from 'react-native';
import { useTheme } from '../../theme';

export interface CardProps extends ViewProps {
  elevated?: boolean;
  highlighted?: boolean;
}

export const Card: React.FC<CardProps> = ({
  elevated = false,
  highlighted = false,
  style,
  children,
  ...rest
}) => {
  const theme = useTheme();

  const containerStyle: ViewStyle = {
    backgroundColor: elevated ? theme.colors.surfaceElevated : theme.colors.surfaceMain,
    borderColor: highlighted ? theme.colors.champagne : theme.colors.borderSubtle,
    borderWidth: 1,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
    ...(elevated ? theme.shadows.elevated : theme.shadows.card),
  };

  return (
    <View style={[styles.base, containerStyle, style]} {...rest}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
});
