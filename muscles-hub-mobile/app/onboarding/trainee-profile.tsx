import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { UserCheck, AlertCircle, CheckCircle } from 'lucide-react-native';
import { useTheme } from '../../src/theme';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { useAuth } from '../../src/context/AuthContext';
import { profileApi } from '../../src/api/profileApi';
import {
  ScreenContainer,
  Header,
  Text,
  Card,
  Button,
  Badge,
  Input,
} from '../../src/components/common';

const traineeProfileSchema = z.object({
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Valid date of birth (YYYY-MM-DD) is required'),
  heightCm: z
    .string()
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num > 0 && num < 1000;
    }, 'Height in cm must be greater than 0'),
  sexCategory: z.string().optional(),
  timeZoneId: z.string().optional(),
});

type TraineeProfileFormData = z.infer<typeof traineeProfileSchema>;

export default function TraineeProfileCompletionScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user, refreshProfileStatus, logout } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TraineeProfileFormData>({
    resolver: zodResolver(traineeProfileSchema),
    defaultValues: {
      dateOfBirth: '1998-04-12',
      heightCm: '178',
      sexCategory: 'Male',
      timeZoneId: 'UTC',
    },
  });

  const onSubmit = async (data: TraineeProfileFormData) => {
    setErrorMessage(null);
    try {
      await profileApi.createTraineeProfile({
        dateOfBirth: data.dateOfBirth,
        heightCm: parseFloat(data.heightCm),
        sexCategory: data.sexCategory?.trim() || undefined,
        timeZoneId: data.timeZoneId?.trim() || 'UTC',
      });

      // Refresh profile status to update session and trigger protected route transition
      await refreshProfileStatus();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('common.error');
      setErrorMessage(msg);
    }
  };

  return (
    <ScreenContainer
      header={
        <Header
          title={t('common.appName')}
          subtitle={t('onboarding.traineeTitle')}
          showBack={false}
          showLanguageToggle={true}
          rightAction={
            <Button
              label={t('common.logout')}
              variant="ghost"
              size="sm"
              onPress={logout}
            />
          }
        />
      }
    >
      <View style={styles.content}>
        {/* Banner Card */}
        <Card elevated highlighted style={styles.bannerCard}>
          <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={styles.headerTextGroup}>
              <Badge label={user?.fullName || 'Trainee'} variant="info" size="sm" />
              <Text variant="h2" weight="bold" style={styles.headerTitle}>
                {t('onboarding.traineeTitle')}
              </Text>
              <Text variant="caption" color={theme.colors.champagne}>
                {t('onboarding.traineeSubtitle')}
              </Text>
            </View>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.colors.champagneSubtle },
              ]}
            >
              <UserCheck color={theme.colors.champagne} size={28} />
            </View>
          </View>
        </Card>

        {/* Error Notification */}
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
                style={[styles.errorText, isRTL ? { marginRight: 8 } : { marginLeft: 8 }]}
              >
                {errorMessage}
              </Text>
            </View>
          </Card>
        )}

        {/* Form Card */}
        <Card elevated style={styles.formCard}>
          <Controller
            control={control}
            name="dateOfBirth"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.dobLabel')}
                placeholder={t('onboarding.dobPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.dateOfBirth ? t('onboarding.errors.dobRequired') : undefined}
              />
            )}
          />

          <Controller
            control={control}
            name="heightCm"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.heightLabel')}
                placeholder={t('onboarding.heightPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="numeric"
                error={errors.heightCm ? t('onboarding.errors.heightRequired') : undefined}
              />
            )}
          />

          <Controller
            control={control}
            name="sexCategory"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.sexLabel')}
                placeholder={t('onboarding.sexPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />

          <Controller
            control={control}
            name="timeZoneId"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.timeZoneLabel')}
                placeholder={t('onboarding.timeZonePlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />

          <Button
            label={isSubmitting ? t('onboarding.submitting') : t('onboarding.submitButton')}
            variant="primary"
            size="lg"
            loading={isSubmitting}
            disabled={isSubmitting}
            onPress={() => {
              handleSubmit(onSubmit)();
            }}
            style={styles.submitBtn}
          />
        </Card>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 24,
  },
  bannerCard: {
    marginBottom: 16,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    marginTop: 6,
    marginBottom: 2,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
});
