import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, Dumbbell, AlertCircle } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useAuth } from '../../src/context/AuthContext';
import {
  ScreenContainer,
  Header,
  Text,
  Card,
  Button,
  Badge,
  Input,
} from '../../src/components/common';
import { LoginDto } from '../../src/types/auth';

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { login, isLoading } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (data: LoginFormData) => {
    setErrorMessage(null);
    try {
      await login(data);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'status' in err) {
        const statusErr = err as { status: number; message?: string };
        if (statusErr.status === 401) {
          setErrorMessage(t('auth.loginFailed'));
          return;
        }
      }
      const rawMessage =
        err instanceof Error ? err.message : t('auth.networkError');
      setErrorMessage(rawMessage || t('auth.loginFailed'));
    }
  };

  const fillQuickAccount = (email: string, pass: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', pass, { shouldValidate: true });
    setErrorMessage(null);
  };

  return (
    <ScreenContainer
      header={
        <Header
          title={t('common.appName')}
          subtitle={t('auth.loginTitle')}
          showBack={false}
          showLanguageToggle={true}
        />
      }
    >
      <View style={styles.content}>
        {/* Brand Banner */}
        <Card elevated highlighted style={styles.brandCard}>
          <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.brandTextGroup}>
              <Badge label={t('common.appName')} variant="champagne" size="sm" />
              <Text variant="h2" weight="bold" style={styles.headerTitle}>
                {t('auth.loginTitle')}
              </Text>
              <Text variant="caption" color={theme.colors.champagne}>
                {t('auth.loginSubtitle')}
              </Text>
            </View>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.colors.champagneSubtle },
              ]}
            >
              <Dumbbell color={theme.colors.champagne} size={30} />
            </View>
          </View>
        </Card>

        {/* Error Alert */}
        {errorMessage && (
          <Card
            style={[
              styles.errorCard,
              {
                backgroundColor: theme.colors.semantic.errorBackground,
                borderColor: theme.colors.semantic.error,
              },
            ]}
          >
            <View style={[styles.errorRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <AlertCircle color={theme.colors.semantic.error} size={20} />
              <Text
                variant="bodySm"
                weight="medium"
                color={theme.colors.semantic.error}
                style={[
                  styles.errorText,
                  isRTL ? { marginRight: 8 } : { marginLeft: 8 },
                ]}
              >
                {errorMessage}
              </Text>
            </View>
          </Card>
        )}

        {/* Login Form */}
        <Card elevated style={styles.formCard}>
          <Controller
            control={control}
            name="email"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.emailLabel')}
                placeholder={t('auth.emailPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                error={errors.email?.message ? t('auth.errors.emailInvalid') : undefined}
              />
            )}
          />

          <Controller
            control={control}
            name="password"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.passwordLabel')}
                placeholder={t('auth.passwordPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                isPassword={true}
                autoCapitalize="none"
                error={errors.password?.message ? t('auth.errors.passwordMinLength') : undefined}
              />
            )}
          />

          <Button
            label={isSubmitting || isLoading ? t('auth.loggingIn') : t('auth.loginButton')}
            variant="primary"
            size="lg"
            loading={isSubmitting || isLoading}
            disabled={isSubmitting || isLoading}
            onPress={() => {
              handleSubmit(onSubmit)();
            }}
            style={styles.submitBtn}
          />

          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
            style={styles.registerLink}
          >
            <Text
              variant="bodySm"
              color={theme.colors.champagne}
              align="center"
              weight="medium"
            >
              {t('auth.noAccount')}
            </Text>
          </TouchableOpacity>
        </Card>

        {/* Quick Test Accounts Helper */}
        <Card style={styles.quickAccountsCard}>
          <Text variant="caption" color={theme.colors.textMuted} weight="semibold" style={styles.quickTitle}>
            Quick Demo Accounts (Development & Verification)
          </Text>
          <View style={[styles.quickButtonsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <TouchableOpacity
              onPress={() => fillQuickAccount('admin@muscleshub.com', 'Admin@123456')}
              style={[styles.quickPill, { borderColor: theme.colors.champagne }]}
            >
              <Text variant="caption" color={theme.colors.champagne} weight="semibold">
                Admin
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => fillQuickAccount('coach@muscleshub.com', 'Coach@123456')}
              style={[styles.quickPill, { borderColor: theme.colors.semantic.warning }]}
            >
              <Text variant="caption" color={theme.colors.semantic.warning} weight="semibold">
                Coach
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => fillQuickAccount('trainee@example.com', 'Trainee@123456')}
              style={[styles.quickPill, { borderColor: theme.colors.semantic.info }]}
            >
              <Text variant="caption" color={theme.colors.semantic.info} weight="semibold">
                Trainee
              </Text>
            </TouchableOpacity>
          </View>
        </Card>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 24,
  },
  brandCard: {
    marginBottom: 16,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandTextGroup: {
    flex: 1,
  },
  headerTitle: {
    marginTop: 6,
    marginBottom: 2,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  errorCard: {
    marginBottom: 16,
    paddingVertical: 12,
  },
  errorRow: {
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
  },
  formCard: {
    marginBottom: 16,
  },
  submitBtn: {
    marginTop: 8,
  },
  registerLink: {
    marginTop: 16,
    paddingVertical: 8,
    alignItems: 'center',
  },
  quickAccountsCard: {
    marginTop: 8,
    borderStyle: 'dashed',
  },
  quickTitle: {
    marginBottom: 10,
  },
  quickButtonsRow: {
    flexWrap: 'wrap',
    gap: 8,
  },
  quickPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: '#171B23',
  },
});
