import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { UserPlus, Dumbbell, AlertCircle } from 'lucide-react-native';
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

const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(2, 'Full name is required (at least 2 characters)')
      .max(100, 'Name cannot exceed 100 characters'),
    email: z
      .string()
      .min(1, 'Email is required')
      .email('Invalid email address'),
    password: z
      .string()
      .min(6, 'Password must be at least 6 characters'),
    confirmPassword: z
      .string()
      .min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormData = z.infer<typeof registerSchema>;

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { register: registerAuth, isLoading } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data: RegisterFormData) => {
    setErrorMessage(null);
    try {
      await registerAuth({
        email: data.email.trim(),
        password: data.password,
        fullName: data.fullName.trim(),
      });
      // On success, AuthProvider sets token & session. Navigation guard automatically
      // takes user to /onboarding/trainee-profile since isProfileComplete is false.
    } catch (err: unknown) {
      if (err && typeof err === 'object') {
        const statusErr = err as { status?: number; message?: string };
        if (statusErr.status === 400 || statusErr.status === 409) {
          setErrorMessage(statusErr.message || t('auth.registrationFailed'));
          return;
        }
      }
      const rawMessage =
        err instanceof Error ? err.message : t('auth.networkError');
      setErrorMessage(rawMessage || t('auth.registrationFailed'));
    }
  };

  return (
    <ScreenContainer
      header={
        <Header
          title={t('common.appName')}
          subtitle={t('auth.registerTitle')}
          showBack={true}
          onBack={() => router.back()}
          showLanguageToggle={true}
        />
      }
    >
      <View style={styles.content}>
        {/* Brand Banner */}
        <Card elevated highlighted style={styles.brandCard}>
          <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.brandTextGroup}>
              <Badge label="Trainee Access" variant="champagne" size="sm" />
              <Text variant="h2" weight="bold" style={styles.headerTitle}>
                {t('auth.registerTitle')}
              </Text>
              <Text variant="caption" color={theme.colors.champagne}>
                {t('auth.registerSubtitle')}
              </Text>
            </View>
            <View style={[styles.iconBox, { backgroundColor: theme.colors.surfaceElevated }]}>
              <UserPlus color={theme.colors.champagne} size={28} />
            </View>
          </View>
        </Card>

        {/* Error Banner */}
        {errorMessage && (
          <Card
            style={[styles.errorCard, { borderColor: theme.colors.semantic.error }]}
          >
            <View
              style={[
                styles.errorRow,
                { flexDirection: isRTL ? 'row-reverse' : 'row' },
              ]}
            >
              <AlertCircle
                color={theme.colors.semantic.error}
                size={20}
                style={{ marginHorizontal: 8 }}
              />
              <Text
                variant="bodySm"
                color={theme.colors.semantic.error}
                style={styles.errorText}
              >
                {errorMessage}
              </Text>
            </View>
          </Card>
        )}

        {/* Registration Form */}
        <Card elevated style={styles.formCard}>
          <Controller
            control={control}
            name="fullName"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.fullNameLabel')}
                placeholder={t('auth.fullNamePlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.fullName?.message}
                autoCapitalize="words"
              />
            )}
          />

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
                error={errors.email?.message}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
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
                error={errors.password?.message}
                isPassword
              />
            )}
          />

          <Controller
            control={control}
            name="confirmPassword"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('auth.confirmPasswordLabel')}
                placeholder={t('auth.confirmPasswordPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.confirmPassword?.message}
                isPassword
              />
            )}
          />

          <Button
            label={isSubmitting || isLoading ? t('auth.registering') : t('auth.registerButton')}
            onPress={() => handleSubmit(onSubmit)()}
            loading={isSubmitting || isLoading}
            variant="primary"
            size="lg"
            style={styles.submitBtn}
          />

          {/* Link to Login */}
          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
            style={styles.loginLink}
          >
            <Text
              variant="bodySm"
              color={theme.colors.champagne}
              align="center"
              weight="medium"
            >
              {t('auth.haveAccount')}
            </Text>
          </TouchableOpacity>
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
  loginLink: {
    marginTop: 18,
    paddingVertical: 10,
    alignItems: 'center',
  },
});
