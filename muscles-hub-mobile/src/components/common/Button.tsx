import React from 'react';
import {
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  TouchableOpacityProps,
} from 'react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  style,
  onPress,
  ...rest
}) => {
  const theme = useTheme();
  const lastPressTime = React.useRef<number>(0);

  const handlePress = (e: any) => {
    if (disabled || loading) return;
    const now = Date.now();
    if (now - lastPressTime.current < 400) {
      return; // debounce accidental duplicate rapid taps
    }
    lastPressTime.current = now;
    onPress?.(e);
  };

  const getContainerStyle = (): ViewStyle => {
    let base: ViewStyle = {
      flexDirection: theme.isRTL ? 'row-reverse' : 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: theme.radii.md,
      minHeight: size === 'sm' ? 38 : size === 'lg' ? 54 : 46,
      paddingHorizontal: size === 'sm' ? theme.spacing.md : size === 'lg' ? theme.spacing.xxl : theme.spacing.lg,
    };

    switch (variant) {
      case 'primary':
        base = {
          ...base,
          backgroundColor: disabled ? theme.colors.surfaceElevated : theme.colors.champagne,
          borderWidth: 0,
        };
        break;
      case 'secondary':
        base = {
          ...base,
          backgroundColor: theme.colors.surfaceElevated,
          borderWidth: 1,
          borderColor: theme.colors.borderSubtle,
        };
        break;
      case 'outline':
        base = {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: disabled ? theme.colors.borderSubtle : theme.colors.champagne,
        };
        break;
      case 'ghost':
        base = {
          ...base,
          backgroundColor: 'transparent',
          borderWidth: 0,
        };
        break;
    }

    if (disabled) {
      base = {
        ...base,
        opacity: 0.5,
      };
    }

    return base;
  };

  const getTextColor = (): string => {
    if (disabled) return theme.colors.textMuted;
    switch (variant) {
      case 'primary':
        return '#090B10'; // Obsidian text on Champagne background
      case 'outline':
        return theme.colors.champagne;
      case 'ghost':
      case 'secondary':
      default:
        return theme.colors.textPrimary;
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      disabled={disabled || loading}
      onPress={handlePress}
      hitSlop={rest.hitSlop || (size === 'sm' ? { top: 6, bottom: 6, left: 6, right: 6 } : undefined)}
      style={[getContainerStyle(), style as ViewStyle]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={getTextColor()}
          style={styles.spinner}
        />
      ) : (
        <>
          {icon && <React.Fragment>{icon}</React.Fragment>}
          <Text
            weight="semibold"
            variant={size === 'sm' ? 'bodySm' : 'body'}
            color={getTextColor()}
            style={[
              icon
                ? theme.isRTL
                  ? { marginRight: theme.spacing.sm }
                  : { marginLeft: theme.spacing.sm }
                : undefined,
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  spinner: {
    marginVertical: 2,
  },
});
