import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  Scale,
  Activity,
  Award,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge } from '../../components/common';
import { workoutApi } from '../../api/workoutApi';
import { nutritionApi } from '../../api/nutritionApi';

export const ProgressView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user } = useAuth();
  const userId = user?.userId || 0;

  // 1. Fetch InBody Assessments
  const {
    data: assessments = [],
    isLoading: assessmentsLoading,
    refetch: refetchAssessments,
  } = useQuery({
    queryKey: ['inbodyAssessments', userId],
    queryFn: () => nutritionApi.getAssessments(userId),
    enabled: !!userId,
  });

  // 2. Fetch Sessions
  const {
    data: sessions = [],
    isLoading: sessionsLoading,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['workoutSessions', userId],
    queryFn: () => workoutApi.getSessions(),
    enabled: !!userId,
  });

  const isRefreshing = assessmentsLoading || sessionsLoading;

  const onRefresh = () => {
    refetchAssessments();
    refetchSessions();
  };

  const completedSessions = sessions.filter((s) => s.status === 1 || !!s.completedAtUtc);
  const latestAssessment = assessments.length > 0 ? assessments[0] : null;

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
      bounces={true}
      alwaysBounceVertical={true}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          tintColor={theme.colors.champagne}
        />
      }
    >
      {/* 1. Header Metrics Card */}
      <Card elevated highlighted style={styles.topCard}>
        <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={{ flex: 1 }}>
            <Badge label="Performance Analytics" variant="champagne" size="sm" />
            <Text variant="h2" weight="bold" style={{ marginTop: 6 }}>
              {t('progress.title')}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Track your body composition and training consistency over time.
            </Text>
          </View>
          <View style={[styles.iconBox, { backgroundColor: theme.colors.surfaceElevated }]}>
            <TrendingUp color={theme.colors.champagne} size={28} />
          </View>
        </View>

        {/* High-level stats row */}
        <View style={[styles.statsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              Workouts
            </Text>
            <Text variant="h2" weight="bold" color={theme.colors.champagne}>
              {completedSessions.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Completed
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              InBody Scans
            </Text>
            <Text variant="h2" weight="bold" color={theme.colors.champagne}>
              {assessments.length}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Total Scans
            </Text>
          </View>

          <View style={[styles.statBox, { backgroundColor: theme.colors.background }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              Weight
            </Text>
            <Text variant="h2" weight="bold" color={theme.colors.champagne}>
              {latestAssessment ? `${latestAssessment.weightKg}` : '--'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              kg
            </Text>
          </View>
        </View>
      </Card>

      {/* 2. InBody Body Composition Metrics */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('progress.inbodyTitle')}
      </Text>

      {assessments.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Scale color={theme.colors.champagne} size={36} style={{ alignSelf: 'center', marginBottom: 10 }} />
          <Text variant="bodySm" weight="bold" align="center">
            {t('progress.noAssessments')}
          </Text>
          <Text variant="caption" color={theme.colors.textMuted} align="center" style={{ marginTop: 4 }}>
            {t('progress.noAssessmentsDesc')}
          </Text>
        </Card>
      ) : (
        assessments.map((item, index) => (
          <Card key={item.id} elevated style={styles.assessmentItemCard}>
            <View style={[styles.assessmentTitleRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={{ flex: 1 }}>
                <Text variant="body" weight="bold">
                  Scan #{item.id} {index === 0 ? '(Latest)' : ''}
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {new Date(item.measuredAtUtc).toLocaleDateString()}
                </Text>
              </View>
              {index === 0 && <Badge label="CURRENT" variant="champagne" size="sm" />}
            </View>

            <View style={styles.metricsGrid}>
              <View style={[styles.metricPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('progress.weight')}
                </Text>
                <Text variant="body" weight="bold">
                  {item.weightKg} kg
                </Text>
              </View>

              <View style={[styles.metricPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('progress.bodyFatPercent')}
                </Text>
                <Text variant="body" weight="bold">
                  {item.bodyFatPercentage ?? '--'}%
                </Text>
              </View>

              <View style={[styles.metricPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('progress.skeletalMuscleMass')}
                </Text>
                <Text variant="body" weight="bold">
                  {item.skeletalMuscleMassKg ?? '--'} kg
                </Text>
              </View>

              <View style={[styles.metricPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('progress.bmr')}
                </Text>
                <Text variant="body" weight="bold">
                  {item.deviceReportedBmrKcal ?? '--'} kcal
                </Text>
              </View>
            </View>
          </Card>
        ))
      )}

      {/* 3. Training Consistency Timeline */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('progress.sessionHistoryTitle')}
      </Text>

      {completedSessions.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Activity color={theme.colors.champagne} size={36} style={{ alignSelf: 'center', marginBottom: 10 }} />
          <Text variant="bodySm" weight="bold" align="center">
            No completed workouts yet
          </Text>
          <Text variant="caption" color={theme.colors.textMuted} align="center" style={{ marginTop: 4 }}>
            Start a workout session from the Workouts tab to begin building your streak!
          </Text>
        </Card>
      ) : (
        completedSessions.map((s) => (
          <Card key={s.id} elevated style={styles.sessionHistoryCard}>
            <View style={[styles.sessionHistoryRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.sessionCircle, { backgroundColor: '#064E3B' }]}>
                <Award color="#34D399" size={20} />
              </View>
              <View style={{ flex: 1, marginHorizontal: 10 }}>
                <Text variant="bodySm" weight="bold">
                  Completed Workout Session #{s.id} ({s.planDayName})
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {new Date(s.startedAtUtc).toLocaleDateString()} • {s.performances?.length || 0} sets performed
                </Text>
              </View>
              <Badge label="Complete" variant="success" size="sm" />
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  topCard: {
    marginBottom: 16,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  statsRow: {
    marginTop: 16,
    gap: 8,
  },
  statBox: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  sectionTitle: {
    marginTop: 14,
    marginBottom: 10,
  },
  assessmentItemCard: {
    marginBottom: 10,
  },
  assessmentTitleRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricPill: {
    width: '48%',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 28,
  },
  sessionHistoryCard: {
    marginBottom: 8,
    paddingVertical: 10,
  },
  sessionHistoryRow: {
    alignItems: 'center',
  },
  sessionCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
