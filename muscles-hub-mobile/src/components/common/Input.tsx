import React, { useState } from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  isPassword?: boolean;
  containerStyle?: ViewStyle;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  isPassword = false,
  containerStyle,
  value,
  onChangeText,
  placeholder,
  editable = true,
  style,
  ...rest
}) => {
  const theme = useTheme();
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [showPassword, setShowPassword] = useState<boolean>(false);

  const getBorderColor = (): string => {
    if (error) return theme.colors.semantic.error;
    if (isFocused) return theme.colors.champagne;
    return theme.colors.borderSubtle;
  };

  const inputStyle: TextStyle = {
    color: editable ? theme.colors.textPrimary : theme.colors.textMuted,
    fontSize: theme.typography.fontSizes.md,
    textAlign: theme.isRTL ? 'right' : 'left',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 12,
    flex: 1,
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <Text
          variant="bodySm"
          weight="semibold"
          color={theme.colors.textPrimary}
          style={styles.label}
        >
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputContainer,
          {
            backgroundColor: theme.colors.surfaceElevated,
            borderColor: getBorderColor(),
            flexDirection: theme.isRTL ? 'row-reverse' : 'row',
          },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          keyboardAppearance="dark"
          secureTextEntry={isPassword && !showPassword}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          editable={editable}
          style={[inputStyle, style]}
          {...rest}
        />

        {isPassword && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            activeOpacity={0.7}
            style={styles.passwordToggle}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            {showPassword ? (
              <EyeOff color={theme.colors.textMuted} size={20} />
            ) : (
              <Eye color={theme.colors.textMuted} size={20} />
            )}
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text variant="caption" color={theme.colors.semantic.error} style={styles.errorText}>
          {error}
        </Text>
      ) : helperText ? (
        <Text variant="caption" color={theme.colors.textMuted} style={styles.helperText}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  inputContainer: {
    borderWidth: 1.5,
    borderRadius: 10,
    alignItems: 'center',
    overflow: 'hidden',
    minHeight: 50,
  },
  passwordToggle: {
    paddingHorizontal: 14,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    marginTop: 4,
  },
  helperText: {
    marginTop: 4,
  },
});
