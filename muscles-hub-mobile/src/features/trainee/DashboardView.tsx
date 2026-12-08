import React from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import {
  Dumbbell,
  Utensils,
  TrendingUp,
  UserCheck,
  Flame,
  ChevronRight,
  Activity,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Button, Badge } from '../../components/common';
import { workoutApi } from '../../api/workoutApi';
import { nutritionApi } from '../../api/nutritionApi';
import { coachApi } from '../../api/coachApi';

interface DashboardViewProps {
  onNavigateTab: (tabKey: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user } = useAuth();
  const userId = user?.userId || 0;

  // Fetch active coach
  const {
    data: activeCoachRel,
    isLoading: coachLoading,
    refetch: refetchCoach,
  } = useQuery({
    queryKey: ['activeCoach', userId],
    queryFn: () => coachApi.getActiveCoach(userId),
    enabled: !!userId,
  });

  // Fetch workout plans
  const {
    data: workoutPlans = [],
    isLoading: plansLoading,
    refetch: refetchWorkoutPlans,
  } = useQuery({
    queryKey: ['workoutPlans', userId],
    queryFn: () => workoutApi.getPlans(),
    enabled: !!userId,
  });

  // Fetch nutrition plans
  const {
    data: nutritionPlans = [],
    isLoading: nutritionLoading,
    refetch: refetchNutritionPlans,
  } = useQuery({
    queryKey: ['nutritionPlans', userId],
    queryFn: () => nutritionApi.getPlans(userId),
    enabled: !!userId,
  });

  // Fetch today's food intake
  const {
    data: intakeMeals = [],
    isLoading: intakeLoading,
    refetch: refetchIntake,
  } = useQuery({
    queryKey: ['intakeMeals', userId],
    queryFn: () => nutritionApi.getIntakeMeals(userId),
    enabled: !!userId,
  });

  // Fetch recent sessions
  const {
    data: sessions = [],
    isLoading: sessionsLoading,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['sessions', userId],
    queryFn: () => workoutApi.getSessions(),
    enabled: !!userId,
  });

  const isRefreshing =
    coachLoading || plansLoading || nutritionLoading || intakeLoading || sessionsLoading;

  const onRefresh = () => {
    refetchCoach();
    refetchWorkoutPlans();
    refetchNutritionPlans();
    refetchIntake();
    refetchSessions();
  };

  const activeWorkoutPlan = workoutPlans.length > 0 ? workoutPlans[0] : null;
  const activeNutritionPlan =
    nutritionPlans.length > 0
      ? nutritionPlans.find((p) => p.status === 'Active') || nutritionPlans[0]
      : null;

  // Calculate today's intake totals
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayMeals = intakeMeals.filter(
    (m) => m.consumedAtUtc && m.consumedAtUtc.slice(0, 10) === todayStr
  );
  const totalCalories = todayMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.calories || 0), 0) || 0),
    0
  );
  const totalProtein = todayMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.proteinGrams || 0), 0) || 0),
    0
  );
  const totalCarbs = todayMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.carbohydrateGrams || 0), 0) || 0),
    0
  );
  const totalFat = todayMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.fatGrams || 0), 0) || 0),
    0
  );

  const recentSessions = sessions.slice(0, 3);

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
      {/* 1. Welcome Card */}
      <Card elevated highlighted style={styles.welcomeCard}>
        <View style={[styles.headerRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={styles.textGroup}>
            <Text variant="caption" color={theme.colors.champagne} weight="semibold">
              {t('trainee.welcome')}
            </Text>
            <Text variant="h2" weight="bold" style={styles.nameText}>
              {user?.fullName || 'Trainee'}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {user?.email}
            </Text>
          </View>
          <View style={[styles.avatarBox, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Dumbbell color={theme.colors.champagne} size={28} />
          </View>
        </View>

        {/* Coach status pill */}
        <View
          style={[
            styles.coachBanner,
            {
              flexDirection: isRTL ? 'row-reverse' : 'row',
              backgroundColor: theme.colors.background,
            },
          ]}
        >
          <UserCheck color={theme.colors.champagne} size={18} />
          <View style={{ flex: 1, marginHorizontal: 8 }}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('trainee.activeCoach')}:
            </Text>
            <Text variant="bodySm" weight="semibold" color={theme.colors.textPrimary}>
              {activeCoachRel ? activeCoachRel.coachName : t('trainee.noActiveCoach')}
            </Text>
          </View>
          {!activeCoachRel && (
            <Button
              label={t('trainee.findCoach')}
              size="sm"
              variant="outline"
              onPress={() => onNavigateTab('trainee_profile')}
            />
          )}
        </View>
      </Card>

      {/* 2. Quick Action Buttons */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('trainee.quickActions')}
      </Text>
      <View style={[styles.quickActionsGrid, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <TouchableOpacity
          onPress={() => onNavigateTab('trainee_workouts')}
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.colors.surfaceMain,
              borderColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#1E293B' }]}>
            <Dumbbell color="#38BDF8" size={22} />
          </View>
          <Text variant="caption" weight="bold" color={theme.colors.textPrimary}>
            {t('trainee.startTodayWorkout')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onNavigateTab('trainee_nutrition')}
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.colors.surfaceMain,
              borderColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#2E1065' }]}>
            <Utensils color="#C084FC" size={22} />
          </View>
          <Text variant="caption" weight="bold" color={theme.colors.textPrimary}>
            {t('trainee.logFood')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => onNavigateTab('trainee_progress')}
          style={[
            styles.actionCard,
            {
              backgroundColor: theme.colors.surfaceMain,
              borderColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <View style={[styles.actionIconBox, { backgroundColor: '#064E3B' }]}>
            <TrendingUp color="#34D399" size={22} />
          </View>
          <Text variant="caption" weight="bold" color={theme.colors.textPrimary}>
            {t('trainee.viewProgress')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 3. Today's Nutrition Summary */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('trainee.todayNutrition')}
      </Text>
      <Card elevated style={styles.nutritionCard}>
        <View style={[styles.nutritionHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Flame color={theme.colors.champagne} size={22} />
            <Text variant="h2" weight="bold" style={{ marginHorizontal: 8 }}>
              {Math.round(totalCalories)}
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('nutrition.kcal')}
            </Text>
          </View>
          {activeNutritionPlan && (
            <Badge
              label={`${Math.round(activeNutritionPlan.targetCalories)} ${t('nutrition.kcal')} target`}
              variant="champagne"
              size="sm"
            />
          )}
        </View>

        {/* Macro Bars / Metrics */}
        <View style={[styles.macroRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
          <View style={[styles.macroPill, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('nutrition.protein')}
            </Text>
            <Text variant="body" weight="bold" color={theme.colors.textPrimary}>
              {Math.round(totalProtein)}g
            </Text>
            {activeNutritionPlan && (
              <Text variant="caption" color={theme.colors.champagne}>
                / {Math.round(activeNutritionPlan.proteinGrams)}g
              </Text>
            )}
          </View>

          <View style={[styles.macroPill, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('nutrition.carbs')}
            </Text>
            <Text variant="body" weight="bold" color={theme.colors.textPrimary}>
              {Math.round(totalCarbs)}g
            </Text>
            {activeNutritionPlan && (
              <Text variant="caption" color={theme.colors.champagne}>
                / {Math.round(activeNutritionPlan.carbohydrateGrams)}g
              </Text>
            )}
          </View>

          <View style={[styles.macroPill, { backgroundColor: theme.colors.surfaceElevated }]}>
            <Text variant="caption" color={theme.colors.textMuted}>
              {t('nutrition.fat')}
            </Text>
            <Text variant="body" weight="bold" color={theme.colors.textPrimary}>
              {Math.round(totalFat)}g
            </Text>
            {activeNutritionPlan && (
              <Text variant="caption" color={theme.colors.champagne}>
                / {Math.round(activeNutritionPlan.fatGrams)}g
              </Text>
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onNavigateTab('trainee_nutrition')}
          style={[styles.linkRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
        >
          <Text variant="caption" color={theme.colors.champagne} weight="semibold">
            {todayMeals.length} meals logged today. Manage intake
          </Text>
          <ChevronRight color={theme.colors.champagne} size={16} />
        </TouchableOpacity>
      </Card>

      {/* 4. Active Workout Plan Summary */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('workouts.activePlan')}
      </Text>
      {activeWorkoutPlan ? (
        <Card elevated style={styles.planCard}>
          <View style={[styles.planHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
            <View style={{ flex: 1 }}>
              <Badge label="Active Plan" variant="champagne" size="sm" />
              <Text variant="h3" weight="bold" style={{ marginTop: 4 }}>
                {activeWorkoutPlan.name}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted}>
                {activeWorkoutPlan.daysCount} scheduled training days
              </Text>
            </View>
          </View>
          <Button
            label={t('workouts.startSession')}
            size="md"
            variant="primary"
            onPress={() => onNavigateTab('trainee_workouts')}
            style={{ marginTop: 12 }}
          />
        </Card>
      ) : (
        <Card style={styles.emptyCard}>
          <Text variant="bodySm" color={theme.colors.textMuted} align="center">
            {t('workouts.noPlans')}
          </Text>
          <Text variant="caption" color={theme.colors.textMuted} align="center" style={{ marginTop: 4 }}>
            {t('workouts.noPlansDesc')}
          </Text>
        </Card>
      )}

      {/* 5. Recent Workout Activity */}
      <Text variant="h3" weight="bold" style={styles.sectionTitle}>
        {t('trainee.recentActivity')}
      </Text>
      {recentSessions.length > 0 ? (
        recentSessions.map((session) => {
          const isSessionDone = session.status === 1 || !!session.completedAtUtc;
          return (
            <Card key={session.id} style={styles.sessionItem}>
              <View style={[styles.sessionRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <View style={[styles.sessionIconBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Activity color={theme.colors.champagne} size={20} />
                </View>
                <View style={{ flex: 1, marginHorizontal: 10 }}>
                  <Text variant="bodySm" weight="semibold">
                    Workout Session #{session.id} ({session.planDayName})
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    {new Date(session.startedAtUtc).toLocaleDateString()} • {isSessionDone ? 'Completed' : 'In Progress'}
                  </Text>
                </View>
                <Badge
                  label={isSessionDone ? 'Done' : 'Active'}
                  variant={isSessionDone ? 'success' : 'champagne'}
                  size="sm"
                />
              </View>
            </Card>
          );
        })
      ) : (
        <Card style={styles.emptyCard}>
          <Text variant="bodySm" color={theme.colors.textMuted} align="center">
            {t('trainee.noRecentActivity')}
          </Text>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  welcomeCard: {
    marginBottom: 16,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textGroup: {
    flex: 1,
  },
  nameText: {
    marginTop: 4,
    marginBottom: 2,
  },
  avatarBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  coachBanner: {
    marginTop: 14,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  sectionTitle: {
    marginTop: 14,
    marginBottom: 10,
  },
  quickActionsGrid: {
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 16,
  },
  actionCard: {
    flex: 1,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 90,
  },
  actionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  nutritionCard: {
    marginBottom: 16,
  },
  nutritionHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  macroRow: {
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 12,
  },
  macroPill: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  linkRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#343B46',
  },
  planCard: {
    marginBottom: 16,
  },
  planHeader: {
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 18,
    marginBottom: 16,
  },
  sessionItem: {
    marginBottom: 8,
    paddingVertical: 10,
  },
  sessionRow: {
    alignItems: 'center',
  },
  sessionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
