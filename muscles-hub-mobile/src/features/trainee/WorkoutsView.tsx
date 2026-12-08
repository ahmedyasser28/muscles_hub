import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Dumbbell,
  CheckCircle,
  Award,
  Timer,
  Edit2,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Button, Badge } from '../../components/common';
import { workoutApi } from '../../api/workoutApi';
import {
  WorkoutSessionResponseDto,
  SessionReportDto,
} from '../../types/workout';

export const WorkoutsView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [selectedDayId, setSelectedDayId] = useState<number | null>(null);
  const [activeSession, setActiveSession] = useState<WorkoutSessionResponseDto | null>(null);
  const [recordedSets, setRecordedSets] = useState<
    Record<number, { reps: number; weight: number }>
  >({});
  const [setInputs, setSetInputs] = useState<
    Record<number, { reps: string; weight: string }>
  >({});
  const [sessionNotes, setSessionNotes] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'plans' | 'history'>('plans');
  const [viewingReport, setViewingReport] = useState<SessionReportDto | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!activeSession) {
      setElapsedSeconds(0);
      return;
    }
    const updateElapsed = () => {
      const start = new Date(activeSession.startedAtUtc).getTime();
      const now = Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((now - start) / 1000)));
    };
    updateElapsed();
    const interval = setInterval(updateElapsed, 1000);
    return () => clearInterval(interval);
  }, [activeSession]);

  const formatElapsed = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
  };

  // Fetch plans
  const { data: plans = [], isLoading: plansLoading } = useQuery({
    queryKey: ['workoutPlans', user?.userId],
    queryFn: () => workoutApi.getPlans(),
  });

  // Automatically select first plan if available
  const currentPlanId = selectedPlanId || (plans.length > 0 ? plans[0].id : null);

  // Fetch plan days
  const { data: planDays = [] } = useQuery({
    queryKey: ['planDays', currentPlanId],
    queryFn: () => (currentPlanId ? workoutApi.getPlanDays(currentPlanId) : Promise.resolve([])),
    enabled: !!currentPlanId,
  });

  // Current selected day
  const currentDayId = selectedDayId || (planDays.length > 0 ? planDays[0].id : null);

  // Fetch day detail
  const { data: dayDetail } = useQuery({
    queryKey: ['planDayDetail', currentPlanId, currentDayId],
    queryFn: () =>
      currentPlanId && currentDayId
        ? workoutApi.getPlanDay(currentPlanId, currentDayId)
        : Promise.resolve(null),
    enabled: !!currentPlanId && !!currentDayId,
  });

  // Fetch all sessions history
  const { data: sessions = [] } = useQuery({
    queryKey: ['workoutSessions', user?.userId],
    queryFn: () => workoutApi.getSessions(),
  });

  // Mutation: Start Session
  const startSessionMutation = useMutation({
    mutationFn: ({ planId, dayId }: { planId: number; dayId: number }) =>
      workoutApi.startSession(planId, dayId),
    onSuccess: (session) => {
      setActiveSession(session);
      setRecordedSets({});
      setSetInputs({});
      setSessionNotes('');
      queryClient.invalidateQueries({ queryKey: ['workoutSessions'] });
    },
    onError: (err: Error) => {
      Alert.alert('Session Error', err.message || 'Could not start session.');
    },
  });

  // Mutation: Record Set Performance
  const recordPerformanceMutation = useMutation({
    mutationFn: ({
      sessionId,
      setId,
      reps,
      weight,
    }: {
      sessionId: number;
      setId: number;
      reps: number;
      weight: number;
    }) =>
      workoutApi.recordPerformance(sessionId, {
        planExerciseSetId: setId,
        actualReps: reps,
        actualWeightKg: weight,
      }),
    onSuccess: (_, vars) => {
      setRecordedSets((prev) => ({
        ...prev,
        [vars.setId]: { reps: vars.reps, weight: vars.weight },
      }));
    },
    onError: (err: Error) => {
      Alert.alert('Record Error', err.message || 'Could not record set.');
    },
  });

  // Mutation: Complete Session
  const completeSessionMutation = useMutation({
    mutationFn: ({ sessionId, notes }: { sessionId: number; notes: string }) =>
      workoutApi.completeSession(sessionId, { notes }),
    onSuccess: () => {
      setActiveSession(null);
      setRecordedSets({});
      setSetInputs({});
      queryClient.invalidateQueries({ queryKey: ['workoutSessions'] });
      Alert.alert('Success', t('workouts.sessionCompleted'));
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not complete session.');
    },
  });

  const handleStartWorkout = () => {
    if (!currentPlanId || !currentDayId) return;
    startSessionMutation.mutate({ planId: currentPlanId, dayId: currentDayId });
  };

  const handleLogSet = (setId: number, targetReps?: number, targetWeight?: number) => {
    if (!activeSession) return;
    const inputs = setInputs[setId] || {};
    const reps = inputs.reps !== undefined && inputs.reps !== '' ? parseInt(inputs.reps, 10) : targetReps || 10;
    const weight = inputs.weight !== undefined && inputs.weight !== '' ? parseFloat(inputs.weight) : targetWeight || 0;

    if (isNaN(reps) || isNaN(weight)) {
      Alert.alert('Invalid values', 'Please enter valid numbers for reps and weight.');
      return;
    }

    recordPerformanceMutation.mutate({
      sessionId: activeSession.id,
      setId,
      reps,
      weight,
    });
  };

  const handleFinishWorkout = () => {
    if (!activeSession) return;
    completeSessionMutation.mutate({
      sessionId: activeSession.id,
      notes: sessionNotes.trim(),
    });
  };

  const viewSessionReport = async (sessionId: number) => {
    try {
      const report = await workoutApi.getSessionReport(sessionId);
      setViewingReport(report);
    } catch {
      Alert.alert('Report Error', 'Could not load session report.');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
      bounces={true}
      alwaysBounceVertical={true}
    >
      {/* Tab Switcher: Plans vs History */}
      <View style={[styles.tabsHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <TouchableOpacity
          onPress={() => setActiveTab('plans')}
          style={[
            styles.segmentBtn,
            activeTab === 'plans' && {
              backgroundColor: theme.colors.champagne,
            },
          ]}
        >
          <Text
            variant="bodySm"
            weight="bold"
            color={activeTab === 'plans' ? '#090B10' : theme.colors.textMuted}
          >
            {t('workouts.title')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setActiveTab('history')}
          style={[
            styles.segmentBtn,
            activeTab === 'history' && {
              backgroundColor: theme.colors.champagne,
            },
          ]}
        >
          <Text
            variant="bodySm"
            weight="bold"
            color={activeTab === 'history' ? '#090B10' : theme.colors.textMuted}
          >
            {t('workouts.sessionHistory')} ({sessions.length})
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'plans' ? (
        <>
          {plans.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Dumbbell color={theme.colors.champagne} size={40} style={{ alignSelf: 'center', marginBottom: 12 }} />
              <Text variant="h3" weight="bold" align="center">
                {t('workouts.noPlans')}
              </Text>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center" style={{ marginTop: 6 }}>
                {t('workouts.noPlansDesc')}
              </Text>
            </Card>
          ) : (
            <>
              {/* Plan Header Card */}
              {plans.map((p) => (
                <Card
                  key={p.id}
                  elevated
                  highlighted={p.id === currentPlanId}
                  style={styles.planCard}
                >
                  <TouchableOpacity
                    onPress={() => setSelectedPlanId(p.id)}
                    style={[styles.planCardRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Badge label="Coaching Plan" variant="champagne" size="sm" />
                        <Badge label={`${p.daysCount} days`} variant="default" size="sm" />
                      </View>
                      <Text variant="h3" weight="bold" style={{ marginTop: 6 }}>
                        {p.name}
                      </Text>
                      {p.description ? (
                        <Text variant="caption" color={theme.colors.textMuted} numberOfLines={2}>
                          {p.description}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                </Card>
              ))}

              {/* Days Selector */}
              {planDays.length > 0 && (
                <>
                  <Text variant="h3" weight="bold" style={styles.sectionTitle}>
                    {t('workouts.trainingDays')}
                  </Text>
                  <ScrollView
                    horizontal
                    nestedScrollEnabled={true}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.daysHorizontal,
                      { flexDirection: isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    {planDays.map((d) => (
                      <TouchableOpacity
                        key={d.id}
                        onPress={() => setSelectedDayId(d.id)}
                        style={[
                          styles.dayPill,
                          {
                            backgroundColor:
                              d.id === currentDayId
                                ? theme.colors.champagne
                                : theme.colors.surfaceMain,
                            borderColor:
                              d.id === currentDayId
                                ? theme.colors.champagne
                                : theme.colors.borderSubtle,
                          },
                        ]}
                      >
                        <Text
                          variant="caption"
                          weight="bold"
                          color={d.id === currentDayId ? '#090B10' : theme.colors.textPrimary}
                        >
                          {t('workouts.day')} {d.order}: {d.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </>
              )}

              {/* Active Session Status Banner */}
              {activeSession && (
                <Card
                  elevated
                  style={[styles.activeSessionBanner, { borderColor: theme.colors.champagne }]}
                >
                  <View style={[styles.activeSessionRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Badge label="IN PROGRESS" variant="champagne" size="sm" />
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            backgroundColor: 'rgba(212, 175, 55, 0.15)',
                            paddingHorizontal: 8,
                            paddingVertical: 2,
                            borderRadius: 12,
                            gap: 4,
                          }}
                        >
                          <Timer size={12} color={theme.colors.champagne} />
                          <Text variant="caption" weight="bold" color={theme.colors.champagne}>
                            {formatElapsed(elapsedSeconds)}
                          </Text>
                        </View>
                      </View>
                      <Text variant="h3" weight="bold" style={{ marginTop: 4 }}>
                        {t('workouts.activeSessionNotice')} #{activeSession.id}
                      </Text>
                      <Text variant="caption" color={theme.colors.champagne}>
                        Started: {new Date(activeSession.startedAtUtc).toLocaleTimeString()}
                      </Text>
                    </View>
                  </View>

                  <TextInput
                    placeholder={t('workouts.sessionNotesPlaceholder')}
                    placeholderTextColor={theme.colors.textMuted}
                    value={sessionNotes}
                    onChangeText={setSessionNotes}
                    style={[
                      styles.notesInput,
                      {
                        backgroundColor: theme.colors.background,
                        color: theme.colors.textPrimary,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                    multiline
                  />

                  <Button
                    label={
                      completeSessionMutation.isPending
                        ? t('workouts.finishing')
                        : t('workouts.finishSession')
                    }
                    variant="primary"
                    size="md"
                    loading={completeSessionMutation.isPending}
                    onPress={handleFinishWorkout}
                    style={{ marginTop: 10 }}
                  />
                </Card>
              )}

              {/* Day Details & Exercises List */}
              {dayDetail && (
                <View style={styles.dayExercisesSection}>
                  <View style={[styles.dayHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <Text variant="h3" weight="bold">
                      {dayDetail.name} ({dayDetail.planExercises?.length || 0} {t('workouts.exercises')})
                    </Text>

                    {!activeSession && (
                      <Button
                        label={t('workouts.startSession')}
                        size="sm"
                        variant="primary"
                        loading={startSessionMutation.isPending}
                        onPress={handleStartWorkout}
                      />
                    )}
                  </View>

                  {dayDetail.planExercises?.map((ex, exIndex) => (
                    <Card key={ex.id} elevated style={styles.exerciseCard}>
                      <View style={[styles.exTitleRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                        <View style={{ flex: 1 }}>
                          <Text variant="body" weight="bold">
                            {exIndex + 1}. {ex.exerciseName}
                          </Text>
                        </View>
                        <Badge label={`${ex.sets?.length || 0} sets`} variant="default" size="sm" />
                      </View>

                      {/* Sets list */}
                      <View style={styles.setsList}>
                        {ex.sets?.map((set) => {
                          const isLogged = !!recordedSets[set.id];
                          const loggedVal = recordedSets[set.id];
                          const inputVal = setInputs[set.id] || {
                            reps: String(set.targetMinReps || set.targetMaxReps || 10),
                            weight: String(set.targetWeightKg || 0),
                          };

                          return (
                            <View
                              key={set.id}
                              style={[
                                styles.setRow,
                                {
                                  flexDirection: isRTL ? 'row-reverse' : 'row',
                                  backgroundColor: isLogged
                                    ? '#064E3B'
                                    : theme.colors.surfaceElevated,
                                },
                              ]}
                            >
                              <View style={styles.setNumberCol}>
                                <Text variant="caption" weight="bold">
                                  S{set.setNumber}
                                </Text>
                              </View>

                              <View style={styles.targetCol}>
                                <Text variant="caption" color={theme.colors.textMuted}>
                                  Target: {set.targetMinReps}-{set.targetMaxReps} reps @ {set.targetWeightKg} kg
                                </Text>
                              </View>

                              {activeSession && !isLogged ? (
                                <View
                                  style={[
                                    styles.inputCol,
                                    { flexDirection: isRTL ? 'row-reverse' : 'row' },
                                  ]}
                                >
                                  <TextInput
                                    style={[
                                      styles.setInput,
                                      {
                                        backgroundColor: theme.colors.background,
                                        color: theme.colors.textPrimary,
                                        borderColor: theme.colors.borderSubtle,
                                      },
                                    ]}
                                    keyboardType="numeric"
                                    placeholder="Reps"
                                    placeholderTextColor={theme.colors.textMuted}
                                    defaultValue={inputVal.reps}
                                    onChangeText={(v) =>
                                      setSetInputs((prev) => ({
                                        ...prev,
                                        [set.id]: { ...(prev[set.id] || {}), reps: v },
                                      }))
                                    }
                                  />
                                  <TextInput
                                    style={[
                                      styles.setInput,
                                      {
                                        backgroundColor: theme.colors.background,
                                        color: theme.colors.textPrimary,
                                        borderColor: theme.colors.borderSubtle,
                                      },
                                    ]}
                                    keyboardType="numeric"
                                    placeholder="Kg"
                                    placeholderTextColor={theme.colors.textMuted}
                                    defaultValue={inputVal.weight}
                                    onChangeText={(v) =>
                                      setSetInputs((prev) => ({
                                        ...prev,
                                        [set.id]: { ...(prev[set.id] || {}), weight: v },
                                      }))
                                    }
                                  />
                                  <TouchableOpacity
                                    onPress={() =>
                                      handleLogSet(set.id, set.targetMinReps, set.targetWeightKg)
                                    }
                                    style={[
                                      styles.logBtn,
                                      { backgroundColor: theme.colors.champagne },
                                    ]}
                                  >
                                    <CheckCircle color="#090B10" size={16} />
                                  </TouchableOpacity>
                                </View>
                              ) : isLogged ? (
                                <View
                                  style={[
                                    styles.loggedBadgeCol,
                                    { flexDirection: 'row', alignItems: 'center', gap: 6 },
                                  ]}
                                >
                                  <Badge
                                    label={`${loggedVal.reps} reps @ ${loggedVal.weight} kg`}
                                    variant="success"
                                    size="sm"
                                  />
                                  {activeSession && (
                                    <TouchableOpacity
                                      onPress={() => {
                                        setRecordedSets((prev) => {
                                          const copy = { ...prev };
                                          delete copy[set.id];
                                          return copy;
                                        });
                                      }}
                                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                      style={{ padding: 2 }}
                                    >
                                      <Edit2 size={12} color={theme.colors.champagne} />
                                    </TouchableOpacity>
                                  )}
                                </View>
                              ) : null}
                            </View>
                          );
                        })}
                      </View>
                    </Card>
                  ))}
                </View>
              )}
            </>
          )}
        </>
      ) : (
        /* History Tab */
        <View style={styles.historySection}>
          {sessions.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                {t('trainee.noRecentActivity')}
              </Text>
            </Card>
          ) : (
            sessions.map((s) => {
              const isDone = s.status === 1 || !!s.completedAtUtc;
              return (
                <Card key={s.id} elevated style={styles.historyCard}>
                  <View style={[styles.historyRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="bold">
                        Session #{s.id} ({s.planDayName})
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        {new Date(s.startedAtUtc).toLocaleDateString()} • Started at{' '}
                        {new Date(s.startedAtUtc).toLocaleTimeString()}
                      </Text>
                      {s.completedAtUtc ? (
                        <Text variant="caption" color={theme.colors.champagne}>
                          Finished: {new Date(s.completedAtUtc).toLocaleTimeString()}
                        </Text>
                      ) : null}
                    </View>

                    <Badge
                      label={isDone ? 'Completed' : 'Incomplete'}
                      variant={isDone ? 'success' : 'champagne'}
                      size="sm"
                    />
                  </View>

                  {isDone && (
                    <Button
                      label="View Summary Report"
                      size="sm"
                      variant="outline"
                      onPress={() => viewSessionReport(s.id)}
                      style={{ marginTop: 10 }}
                    />
                  )}
                </Card>
              );
            })
          )}

          {/* Session Report Modal Preview */}
          {viewingReport && (
            <Card elevated highlighted style={styles.reportCard}>
              <View style={[styles.reportHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                <Award color={theme.colors.champagne} size={24} />
                <Text variant="h3" weight="bold" style={{ flex: 1, marginHorizontal: 8 }}>
                  Session #{viewingReport.id} Report
                </Text>
                <TouchableOpacity onPress={() => setViewingReport(null)}>
                  <Text variant="caption" color={theme.colors.champagne} weight="bold">
                    Close
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.reportMetricsGrid}>
                <View style={[styles.reportMetricBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Duration
                  </Text>
                  <Text variant="body" weight="bold">
                    {Math.round(viewingReport.durationMinutes || 0)} min
                  </Text>
                </View>

                <View style={[styles.reportMetricBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Volume Lifted
                  </Text>
                  <Text variant="body" weight="bold">
                    {Math.round(viewingReport.totalVolumeKg || 0)} kg
                  </Text>
                </View>

                <View style={[styles.reportMetricBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Sets Count
                  </Text>
                  <Text variant="body" weight="bold">
                    {viewingReport.performancesCount}
                  </Text>
                </View>
              </View>
            </Card>
          )}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  tabsHeader: {
    flexDirection: 'row',
    backgroundColor: '#171B23',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 6,
  },
  planCard: {
    marginBottom: 12,
  },
  planCardRow: {
    alignItems: 'center',
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 10,
  },
  daysHorizontal: {
    gap: 8,
    paddingBottom: 10,
  },
  dayPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  activeSessionBanner: {
    marginVertical: 12,
    borderWidth: 1,
  },
  activeSessionRow: {
    alignItems: 'center',
  },
  notesInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    minHeight: 50,
    marginTop: 10,
    fontSize: 14,
  },
  dayExercisesSection: {
    marginTop: 12,
  },
  dayHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseCard: {
    marginBottom: 12,
  },
  exTitleRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  setsList: {
    gap: 6,
  },
  setRow: {
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setNumberCol: {
    width: 32,
  },
  targetCol: {
    flex: 1,
  },
  inputCol: {
    alignItems: 'center',
    gap: 6,
  },
  setInput: {
    width: 52,
    height: 34,
    borderWidth: 1,
    borderRadius: 6,
    textAlign: 'center',
    fontSize: 13,
  },
  logBtn: {
    width: 34,
    height: 34,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loggedBadgeCol: {
    alignItems: 'flex-end',
  },
  emptyCard: {
    paddingVertical: 32,
    marginTop: 20,
  },
  historySection: {
    gap: 10,
  },
  historyCard: {
    marginBottom: 10,
  },
  historyRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reportCard: {
    marginTop: 16,
  },
  reportHeader: {
    alignItems: 'center',
    marginBottom: 12,
  },
  reportMetricsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  reportMetricBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
});
