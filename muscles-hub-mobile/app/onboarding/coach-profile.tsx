import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslation } from 'react-i18next';
import { Award, AlertCircle } from 'lucide-react-native';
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

const coachProfileSchema = z
  .object({
    professionalTitle: z.string().min(1, 'Professional title is required'),
    specialties: z.string().optional(),
    bio: z.string().optional(),
    qualifications: z.string().optional(),
  })
  .refine(
    (data) => {
      const hasSpecialties = data.specialties && data.specialties.trim().length > 0;
      const hasBio = data.bio && data.bio.trim().length > 0;
      return hasSpecialties || hasBio;
    },
    {
      message: 'Please provide either Specialties or Bio',
      path: ['specialties'],
    }
  );

type CoachProfileFormData = z.infer<typeof coachProfileSchema>;

export default function CoachProfileCompletionScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user, refreshProfileStatus, logout } = useAuth();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CoachProfileFormData>({
    resolver: zodResolver(coachProfileSchema),
    defaultValues: {
      professionalTitle: 'Certified Strength & Conditioning Specialist',
      specialties: 'Hypertrophy, Powerlifting, Body Recomposition',
      bio: 'Dedicated coach helping athletes and trainees maximize performance and strength.',
      qualifications: 'CSCS, NASM-CPT',
    },
  });

  const onSubmit = async (data: CoachProfileFormData) => {
    setErrorMessage(null);
    try {
      await profileApi.createCoachProfile({
        professionalTitle: data.professionalTitle.trim(),
        specialties: data.specialties?.trim() || undefined,
        bio: data.bio?.trim() || undefined,
        qualifications: data.qualifications?.trim() || undefined,
      });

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
          subtitle={t('onboarding.coachTitle')}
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
              <Badge label={user?.fullName || 'Coach'} variant="warning" size="sm" />
              <Text variant="h2" weight="bold" style={styles.headerTitle}>
                {t('onboarding.coachTitle')}
              </Text>
              <Text variant="caption" color={theme.colors.champagne}>
                {t('onboarding.coachSubtitle')}
              </Text>
            </View>
            <View
              style={[
                styles.iconBox,
                { backgroundColor: theme.colors.champagneSubtle },
              ]}
            >
              <Award color={theme.colors.champagne} size={28} />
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
            name="professionalTitle"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.profTitleLabel')}
                placeholder={t('onboarding.profTitlePlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={
                  errors.professionalTitle
                    ? t('onboarding.errors.profTitleRequired')
                    : undefined
                }
              />
            )}
          />

          <Controller
            control={control}
            name="specialties"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.specialtiesLabel')}
                placeholder={t('onboarding.specialtiesPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={
                  errors.specialties
                    ? t('onboarding.errors.coachDetailRequired')
                    : undefined
                }
              />
            )}
          />

          <Controller
            control={control}
            name="bio"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.bioLabel')}
                placeholder={t('onboarding.bioPlaceholder')}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={3}
                style={styles.multilineInput}
              />
            )}
          />

          <Controller
            control={control}
            name="qualifications"
            render={({ field: { onChange, onBlur, value } }) => (
              <Input
                label={t('onboarding.qualificationsLabel')}
                placeholder={t('onboarding.qualificationsPlaceholder')}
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
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  submitBtn: {
    marginTop: 8,
  },
});
