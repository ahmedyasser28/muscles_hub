import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  ScrollView,
  Modal,
  Alert,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Dumbbell,
  Plus,
  Play,
  Calendar,
  Layers,
  ChevronDown,
  ChevronUp,
  X,
  PlusCircle,
  CheckCircle,
  Trash2,
  TrendingUp,
  Edit2,
  AlertCircle,
  Search,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { coachApi } from '../../api/coachApi';
import { workoutApi } from '../../api/workoutApi';
import {
  CoachingPlanResponseDto,
  PlanDayResponseDto,
  ExerciseResponseDto,
  PlanProgressDto,
  OverloadRecommendationsDto,
} from '../../types/workout';
import { CoachTraineeRelationshipDto } from '../../types/coach';

export const CoachPlansView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();
  const coachId = user?.userId ? Number(user.userId) : 0;

  const [activeTab, setActiveTab] = useState<'plans' | 'exercises'>('plans');
  const [loading, setLoading] = useState(true);

  // Plans data
  const [plans, setPlans] = useState<CoachingPlanResponseDto[]>([]);
  const [trainees, setTrainees] = useState<CoachTraineeRelationshipDto[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<CoachingPlanResponseDto | null>(null);
  const [planDays, setPlanDays] = useState<PlanDayResponseDto[]>([]);
  const [loadingDays, setLoadingDays] = useState(false);

  // Exercises data
  const [exercises, setExercises] = useState<ExerciseResponseDto[]>([]);

  // Modals
  const [showCreatePlanModal, setShowCreatePlanModal] = useState(false);
  const [showAddDayModal, setShowAddDayModal] = useState(false);
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);
  const [showCreateExerciseModal, setShowCreateExerciseModal] = useState(false);
  const [showEditExerciseModal, setShowEditExerciseModal] = useState(false);
  const [showOverloadModal, setShowOverloadModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Progressive Overload & Progress data
  const [planProgress, setPlanProgress] = useState<PlanProgressDto | null>(null);
  const [overloadRecs, setOverloadRecs] = useState<OverloadRecommendationsDto | null>(null);
  const [loadingOverload, setLoadingOverload] = useState(false);

  // Edit Exercise form state
  const [editingExercise, setEditingExercise] = useState<ExerciseResponseDto | null>(null);
  const [editExerciseName, setEditExerciseName] = useState('');
  const [editExerciseDescription, setEditExerciseDescription] = useState('');

  // Create Plan form state
  const [planName, setPlanName] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [selectedTraineeId, setSelectedTraineeId] = useState<number | null>(null);
  const [planStartDate, setPlanStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [planEndDate, setPlanEndDate] = useState(
    new Date(Date.now() + 84 * 86400000).toISOString().split('T')[0]
  ); // 12 weeks

  // Add Day form state
  const [dayName, setDayName] = useState('Push Day (Chest, Shoulders, Triceps)');
  const [dayOrder, setDayOrder] = useState('1');
  const [sessionsPerWeek, setSessionsPerWeek] = useState('1');

  // Add Exercise to Day form state
  const [selectedDayId, setSelectedDayId] = useState<number | null>(null);
  const [selectedExerciseId, setSelectedExerciseId] = useState<number | null>(null);
  const [exerciseOrder, setExerciseOrder] = useState('1');
  const [prescribedSets, setPrescribedSets] = useState<
    Array<{
      setNumber: number;
      targetMinReps: string;
      targetMaxReps: string;
      targetWeightKg: string;
    }>
  >([
    { setNumber: 1, targetMinReps: '8', targetMaxReps: '12', targetWeightKg: '60' },
    { setNumber: 2, targetMinReps: '8', targetMaxReps: '10', targetWeightKg: '65' },
    { setNumber: 3, targetMinReps: '6', targetMaxReps: '8', targetWeightKg: '70' },
  ]);

  // Search filters
  const [planSearch, setPlanSearch] = useState('');
  const [exerciseSearch, setExerciseSearch] = useState('');

  // Create Exercise form state
  const [newExerciseName, setNewExerciseName] = useState('');
  const [newExerciseDescription, setNewExerciseDescription] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [plansRes, traineesRes, exercisesRes] = await Promise.allSettled([
        workoutApi.getPlans(),
        coachId ? coachApi.getCoachTrainees(coachId) : Promise.resolve([]),
        coachApi.getExercises(),
      ]);

      if (plansRes.status === 'fulfilled') setPlans(plansRes.value);
      if (traineesRes.status === 'fulfilled') {
        setTrainees(traineesRes.value);
        if (traineesRes.value.length > 0 && !selectedTraineeId) {
          setSelectedTraineeId(traineesRes.value[0].traineeId);
        }
      }
      if (exercisesRes.status === 'fulfilled') {
        setExercises(exercisesRes.value);
        if (exercisesRes.value.length > 0 && !selectedExerciseId) {
          setSelectedExerciseId(exercisesRes.value[0].id);
        }
      }
    } catch {
      // Non-fatal
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [coachId]);

  const loadPlanDays = async (planId: number) => {
    setLoadingDays(true);
    try {
      const days = await workoutApi.getPlanDays(planId);
      setPlanDays(days);
    } catch {
      // Non-fatal
    } finally {
      setLoadingDays(false);
    }
  };

  const handleSelectPlan = (plan: CoachingPlanResponseDto) => {
    if (selectedPlan?.id === plan.id) {
      setSelectedPlan(null);
    } else {
      setSelectedPlan(plan);
      loadPlanDays(plan.id);
    }
  };

  // Create Coaching Plan
  const handleCreatePlan = async () => {
    if (!planName.trim()) {
      Alert.alert('Required', 'Please enter a plan name.');
      return;
    }
    if (!selectedTraineeId) {
      Alert.alert('Required', 'Please select an assigned trainee.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.createCoachingPlan({
        name: planName.trim(),
        description: planDescription.trim() || undefined,
        traineeId: selectedTraineeId,
        startDate: planStartDate,
        endDate: planEndDate,
      });
      setShowCreatePlanModal(false);
      setPlanName('');
      setPlanDescription('');
      Alert.alert('Success', 'Coaching plan created successfully.');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create plan.');
    } finally {
      setActionLoading(false);
    }
  };

  // Activate Plan
  const handleActivatePlan = async (planId: number) => {
    setActionLoading(true);
    try {
      await coachApi.activatePlan(planId);
      Alert.alert('Activated', 'Coaching plan is now active for the athlete.');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to activate plan.');
    } finally {
      setActionLoading(false);
    }
  };

  // Add Plan Day
  const handleAddDay = async () => {
    if (!selectedPlan) return;
    if (!dayName.trim()) {
      Alert.alert('Required', 'Please enter a training day name.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.createPlanDay(selectedPlan.id, {
        name: dayName.trim(),
        order: parseInt(dayOrder, 10) || 1,
        sessionsPerWeek: parseInt(sessionsPerWeek, 10) || 1,
      });
      setShowAddDayModal(false);
      Alert.alert('Success', 'Training day added to plan.');
      loadPlanDays(selectedPlan.id);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to add day.');
    } finally {
      setActionLoading(false);
    }
  };

  // Set rows management
  const handleAddSetRow = () => {
    setPrescribedSets((prev) => [
      ...prev,
      {
        setNumber: prev.length + 1,
        targetMinReps: '8',
        targetMaxReps: '12',
        targetWeightKg: '60',
      },
    ]);
  };

  const handleRemoveSetRow = (index: number) => {
    if (prescribedSets.length <= 1) return;
    setPrescribedSets((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }))
    );
  };

  const handleUpdateSetRow = (
    index: number,
    field: 'targetMinReps' | 'targetMaxReps' | 'targetWeightKg',
    value: string
  ) => {
    setPrescribedSets((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Add Exercise to Day
  const handleAddExerciseToDay = async () => {
    if (!selectedPlan || !selectedDayId || !selectedExerciseId) {
      Alert.alert('Required', 'Please select day and exercise.');
      return;
    }
    if (prescribedSets.length === 0) {
      Alert.alert('Required', 'Please configure at least one prescribed set.');
      return;
    }

    const sets = prescribedSets.map((s) => ({
      setNumber: s.setNumber,
      targetMinReps: parseInt(s.targetMinReps, 10) || 8,
      targetMaxReps: parseInt(s.targetMaxReps, 10) || 12,
      targetWeightKg: parseFloat(s.targetWeightKg) || 0,
    }));

    setActionLoading(true);
    try {
      await coachApi.addExerciseToDay(selectedPlan.id, selectedDayId, {
        exerciseId: selectedExerciseId,
        order: parseInt(exerciseOrder, 10) || 1,
        sets,
      });
      setShowAddExerciseModal(false);
      Alert.alert('Success', 'Exercise added to training day.');
      loadPlanDays(selectedPlan.id);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to add exercise.');
    } finally {
      setActionLoading(false);
    }
  };

  // Create Exercise
  const handleCreateExercise = async () => {
    if (!newExerciseName.trim()) {
      Alert.alert('Required', 'Please enter exercise name.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.createExercise({
        name: newExerciseName.trim(),
        description: newExerciseDescription.trim() || undefined,
      });
      setShowCreateExerciseModal(false);
      setNewExerciseName('');
      setNewExerciseDescription('');
      Alert.alert('Success', 'Exercise created in your library.');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create exercise.');
    } finally {
      setActionLoading(false);
    }
  };

  // Cancel Coaching Plan
  const handleCancelPlan = (planId: number) => {
    Alert.alert(
      'Cancel Coaching Plan',
      'Are you sure you want to cancel this plan? The athlete will no longer have an active workout split.',
      [
        { text: 'Keep Plan', style: 'cancel' },
        {
          text: 'Cancel Plan',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await coachApi.cancelPlan(planId);
              Alert.alert('Cancelled', 'Coaching plan has been cancelled.');
              loadData();
              if (selectedPlan?.id === planId) {
                setSelectedPlan(null);
              }
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to cancel plan.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Load Overload Recommendations & Plan Progress
  const handleLoadOverload = async (plan: CoachingPlanResponseDto) => {
    setSelectedPlan(plan);
    setShowOverloadModal(true);
    setLoadingOverload(true);
    try {
      const [progRes, overloadRes] = await Promise.allSettled([
        coachApi.getPlanProgress(plan.id),
        coachApi.getPlanOverloadRecommendations(plan.id),
      ]);
      if (progRes.status === 'fulfilled') setPlanProgress(progRes.value);
      if (overloadRes.status === 'fulfilled') setOverloadRecs(overloadRes.value);
    } catch {
      // Non-fatal
    } finally {
      setLoadingOverload(false);
    }
  };

  // Delete Plan Day
  const handleDeletePlanDay = (planId: number, dayId: number) => {
    Alert.alert(
      'Delete Training Day',
      'Are you sure you want to delete this training day and its prescribed exercises?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await coachApi.deletePlanDay(planId, dayId);
              Alert.alert('Deleted', 'Training day removed from plan.');
              loadPlanDays(planId);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete training day.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Delete Exercise from Plan Day
  const handleDeletePlanExercise = (planId: number, dayId: number, planExerciseId: number) => {
    Alert.alert(
      'Remove Exercise',
      'Are you sure you want to remove this exercise from the training day?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await coachApi.deletePlanExercise(planId, dayId, planExerciseId);
              Alert.alert('Removed', 'Exercise removed from day.');
              loadPlanDays(planId);
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to remove exercise.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Delete Exercise from Library
  const handleDeleteExercise = (exerciseId: number) => {
    Alert.alert(
      'Delete Exercise',
      'Are you sure you want to delete this exercise from your library? Plans referencing it may be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setActionLoading(true);
            try {
              await coachApi.deleteExercise(exerciseId);
              Alert.alert('Deleted', 'Exercise deleted from library.');
              loadData();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to delete exercise.');
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Open Edit Exercise
  const handleOpenEditExercise = (ex: ExerciseResponseDto) => {
    setEditingExercise(ex);
    setEditExerciseName(ex.name);
    setEditExerciseDescription(ex.description || '');
    setShowEditExerciseModal(true);
  };

  // Save Edit Exercise
  const handleSaveEditExercise = async () => {
    if (!editingExercise || !editExerciseName.trim()) {
      Alert.alert('Required', 'Please enter exercise name.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.updateExercise(editingExercise.id, {
        name: editExerciseName.trim(),
        description: editExerciseDescription.trim() || undefined,
      });
      setShowEditExerciseModal(false);
      setEditingExercise(null);
      Alert.alert('Updated', 'Exercise updated successfully.');
      loadData();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update exercise.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredPlans = plans.filter((p) => {
    if (!planSearch.trim()) return true;
    const q = planSearch.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.description && p.description.toLowerCase().includes(q))
    );
  });

  const filteredExercises = exercises.filter((ex) => {
    if (!exerciseSearch.trim()) return true;
    const q = exerciseSearch.toLowerCase();
    return (
      (ex.name && ex.name.toLowerCase().includes(q)) ||
      (ex.description && ex.description.toLowerCase().includes(q))
    );
  });

  return (
    <View style={styles.container}>
      {/* Header with Switcher */}
      <Card style={styles.headerCard}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text variant="h2" weight="bold">
              Coaching Plans & Exercises
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Design workout splits, plan days, and exercise progressions
            </Text>
          </View>
        </View>

        {/* Tab switch */}
        <View
          style={[
            styles.tabSwitch,
            {
              backgroundColor: theme.colors.surfaceElevated,
              flexDirection: theme.isRTL ? 'row-reverse' : 'row',
            },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'plans' && { backgroundColor: theme.colors.champagne },
            ]}
            onPress={() => setActiveTab('plans')}
          >
            <Text
              variant="bodySm"
              weight="bold"
              color={activeTab === 'plans' ? '#090B10' : theme.colors.textMuted}
            >
              Workout Plans ({plans.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.tabButton,
              activeTab === 'exercises' && { backgroundColor: theme.colors.champagne },
            ]}
            onPress={() => setActiveTab('exercises')}
          >
            <Text
              variant="bodySm"
              weight="bold"
              color={activeTab === 'exercises' ? '#090B10' : theme.colors.textMuted}
            >
              Exercise Library ({exercises.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={{ marginTop: 12 }}>
          <Input
            placeholder={
              activeTab === 'plans'
                ? 'Search coaching plans...'
                : 'Search exercise library...'
            }
            value={activeTab === 'plans' ? planSearch : exerciseSearch}
            onChangeText={activeTab === 'plans' ? setPlanSearch : setExerciseSearch}
          />
        </View>
      </Card>

      {/* Main Content */}
      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : activeTab === 'plans' ? (
        <View style={styles.plansContainer}>
          {/* Create Plan Button */}
          <Button
            label="Create New Coaching Plan"
            variant="primary"
            icon={<Plus size={18} color="#090B10" />}
            onPress={() => setShowCreatePlanModal(true)}
            disabled={trainees.length === 0}
          />
          {trainees.length === 0 && (
            <Text variant="caption" color={theme.colors.semantic.warning} style={{ textAlign: 'center' }}>
              Assign an athlete to your roster before creating coaching plans.
            </Text>
          )}

          {/* Plans List */}
          {filteredPlans.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Dumbbell size={36} color={theme.colors.textMuted} />
              <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
                {planSearch ? 'No Matching Plans Found' : 'No Plans Created Yet'}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted}>
                {planSearch
                  ? 'Try a different search keyword.'
                  : 'Create an individualized plan split for your athletes.'}
              </Text>
            </Card>
          ) : (
            filteredPlans.map((plan) => {
              const isSelected = selectedPlan?.id === plan.id;
              const isActive = plan.status === 1 || (plan.status as unknown as string) === 'Active';
              return (
                <Card
                  key={plan.id}
                  style={[
                    styles.planCard,
                    isSelected && { borderColor: theme.colors.champagne },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => handleSelectPlan(plan)}
                    activeOpacity={0.7}
                    style={[
                      styles.planHeader,
                      { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text variant="body" weight="bold">
                          {plan.name}
                        </Text>
                        <Badge
                          label={isActive ? 'Active' : 'Draft'}
                          variant={isActive ? 'success' : 'default'}
                          size="sm"
                        />
                      </View>
                      <Text variant="caption" color={theme.colors.champagne}>
                        Athlete: {plan.traineeName}
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        {plan.startDate} → {plan.endDate} • {plan.daysCount || planDays.length} Days
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 6 }}>
                      {isSelected ? (
                        <ChevronUp size={20} color={theme.colors.champagne} />
                      ) : (
                        <ChevronDown size={20} color={theme.colors.textMuted} />
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Expanded Plan Days & Exercise Management */}
                  {isSelected && (
                    <View style={styles.planDetails}>
                      {/* Plan Level Action Bar */}
                      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                        <Button
                          label="Progress & Overload"
                          variant="secondary"
                          size="sm"
                          icon={<TrendingUp size={14} color={theme.colors.champagne} />}
                          onPress={() => handleLoadOverload(plan)}
                          style={{ flex: 1, minWidth: 140 }}
                        />

                        {!isActive ? (
                          <Button
                            label="Activate Plan"
                            variant="primary"
                            size="sm"
                            icon={<CheckCircle size={14} color="#090B10" />}
                            loading={actionLoading}
                            onPress={() => handleActivatePlan(plan.id)}
                            style={{ flex: 1, minWidth: 120 }}
                          />
                        ) : (
                          <Button
                            label="Cancel Plan"
                            variant="outline"
                            size="sm"
                            icon={<AlertCircle size={14} color={theme.colors.semantic.error} />}
                            loading={actionLoading}
                            onPress={() => handleCancelPlan(plan.id)}
                            style={{ flex: 1, minWidth: 120, borderColor: theme.colors.semantic.error }}
                          />
                        )}
                      </View>

                      <View
                        style={[
                          styles.daysHeaderRow,
                          { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                        ]}
                      >
                        <Text variant="bodySm" weight="bold" color={theme.colors.champagne}>
                          Training Days ({planDays.length})
                        </Text>
                        <Button
                          label="Add Day"
                          size="sm"
                          variant="secondary"
                          icon={<Plus size={14} color={theme.colors.champagne} />}
                          onPress={() => setShowAddDayModal(true)}
                        />
                      </View>

                      {loadingDays ? (
                        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 12 }} />
                      ) : planDays.length === 0 ? (
                        <Text variant="caption" color={theme.colors.textMuted}>
                          No days added yet. Click 'Add Day' to build workouts.
                        </Text>
                      ) : (
                        planDays.map((day) => (
                          <View key={day.id} style={styles.dayItem}>
                            <View
                              style={[
                                styles.dayTitleRow,
                                { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text variant="bodySm" weight="bold">
                                  Day {day.order}: {day.name}
                                </Text>
                                <Text variant="caption" color={theme.colors.textMuted}>
                                  {day.sessionsPerWeek} session/week • {day.planExercises?.length || 0} exercises
                                </Text>
                              </View>
                              <View style={{ flexDirection: 'row', gap: 6 }}>
                                <Button
                                  label="Add Exercise"
                                  size="sm"
                                  variant="outline"
                                  onPress={() => {
                                    setSelectedDayId(day.id);
                                    setShowAddExerciseModal(true);
                                  }}
                                />
                                <TouchableOpacity
                                  onPress={() => handleDeletePlanDay(plan.id, day.id)}
                                  style={{
                                    padding: 6,
                                    borderRadius: 6,
                                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                  }}
                                >
                                  <Trash2 size={16} color={theme.colors.semantic.error} />
                                </TouchableOpacity>
                              </View>
                            </View>

                            {/* Exercises within day */}
                            {day.planExercises && day.planExercises.length > 0 && (
                              <View style={styles.exercisesList}>
                                {day.planExercises.map((ex) => (
                                  <View
                                    key={ex.id}
                                    style={[
                                      styles.exerciseRow,
                                      {
                                        flexDirection: theme.isRTL ? 'row-reverse' : 'row',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                      },
                                    ]}
                                  >
                                    <View style={{ flex: 1 }}>
                                      <Text variant="caption" weight="semibold">
                                        {ex.order}. {ex.exerciseName}
                                      </Text>
                                      <Text variant="caption" color={theme.colors.textMuted}>
                                        {ex.sets?.length || 0} Sets: {ex.sets?.[0]?.targetMinReps}-{ex.sets?.[0]?.targetMaxReps} reps @ {ex.sets?.[0]?.targetWeightKg}kg
                                      </Text>
                                    </View>
                                    <TouchableOpacity
                                      onPress={() => handleDeletePlanExercise(plan.id, day.id, ex.id)}
                                      style={{ padding: 4 }}
                                    >
                                      <Trash2 size={14} color={theme.colors.semantic.error} />
                                    </TouchableOpacity>
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </Card>
              );
            })
          )}
        </View>
      ) : (
        /* Exercise Library Tab */
        <View style={styles.exercisesContainer}>
          <Button
            label="Create New Exercise"
            variant="primary"
            icon={<Plus size={18} color="#090B10" />}
            onPress={() => setShowCreateExerciseModal(true)}
          />

          {filteredExercises.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Dumbbell size={36} color={theme.colors.textMuted} />
              <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
                {exerciseSearch ? 'No Matching Exercises Found' : 'No Exercises in Library'}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted}>
                {exerciseSearch
                  ? 'Try a different search query.'
                  : 'Create custom movement patterns to prescribe in athlete plans.'}
              </Text>
            </Card>
          ) : (
            filteredExercises.map((ex) => (
              <Card key={ex.id} style={styles.exerciseCard}>
                <View
                  style={[
                    styles.exerciseHeader,
                    { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text variant="body" weight="bold">
                      {ex.name}
                    </Text>
                    {ex.description && (
                      <Text variant="caption" color={theme.colors.textMuted} numberOfLines={2}>
                        {ex.description}
                      </Text>
                    )}
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <TouchableOpacity
                      onPress={() => handleOpenEditExercise(ex)}
                      style={{
                        padding: 6,
                        borderRadius: 6,
                        backgroundColor: theme.colors.surfaceElevated,
                      }}
                    >
                      <Edit2 size={16} color={theme.colors.champagne} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteExercise(ex.id)}
                      style={{
                        padding: 6,
                        borderRadius: 6,
                        backgroundColor: 'rgba(239, 68, 68, 0.15)',
                      }}
                    >
                      <Trash2 size={16} color={theme.colors.semantic.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            ))
          )}
        </View>
      )}

      {/* Create Plan Modal */}
      <Modal visible={showCreatePlanModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Create Coaching Plan
              </Text>
              <TouchableOpacity onPress={() => setShowCreatePlanModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Text variant="caption" weight="semibold" style={{ marginBottom: 4 }}>
                Assign to Athlete *
              </Text>
              <View style={styles.traineeSelector}>
                {trainees.map((tItem) => (
                  <TouchableOpacity
                    key={tItem.traineeId}
                    style={[
                      styles.traineeOption,
                      selectedTraineeId === tItem.traineeId && {
                        borderColor: theme.colors.champagne,
                        backgroundColor: '#1E232E',
                      },
                    ]}
                    onPress={() => setSelectedTraineeId(tItem.traineeId)}
                  >
                    <Text
                      variant="caption"
                      weight={selectedTraineeId === tItem.traineeId ? 'bold' : 'regular'}
                      color={selectedTraineeId === tItem.traineeId ? theme.colors.champagne : theme.colors.textPrimary}
                    >
                      {tItem.traineeName}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Plan Name *"
                value={planName}
                onChangeText={setPlanName}
                placeholder="e.g. 12-Week Hypertrophy Split"
              />
              <Input
                label="Description"
                value={planDescription}
                onChangeText={setPlanDescription}
                placeholder="Target goals, volume progression, deload schedule"
                multiline
              />
              <Input
                label="Start Date (YYYY-MM-DD) *"
                value={planStartDate}
                onChangeText={setPlanStartDate}
                placeholder="2026-11-10"
              />
              <Input
                label="End Date (YYYY-MM-DD) *"
                value={planEndDate}
                onChangeText={setPlanEndDate}
                placeholder="2027-02-02"
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowCreatePlanModal(false)}
                />
                <Button
                  label="Create Plan"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleCreatePlan}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Add Plan Day Modal */}
      <Modal visible={showAddDayModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Add Training Day
              </Text>
              <TouchableOpacity onPress={() => setShowAddDayModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Day Name *"
                value={dayName}
                onChangeText={setDayName}
                placeholder="e.g. Upper Body Strength"
              />
              <Input
                label="Day Order *"
                keyboardType="numeric"
                value={dayOrder}
                onChangeText={setDayOrder}
                placeholder="1"
              />
              <Input
                label="Sessions Per Week *"
                keyboardType="numeric"
                value={sessionsPerWeek}
                onChangeText={setSessionsPerWeek}
                placeholder="1"
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowAddDayModal(false)}
                />
                <Button
                  label="Save Day"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleAddDay}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Add Exercise to Day Modal */}
      <Modal visible={showAddExerciseModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Add Exercise to Day
              </Text>
              <TouchableOpacity onPress={() => setShowAddExerciseModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Text variant="caption" weight="semibold" style={{ marginBottom: 4 }}>
                Select Exercise *
              </Text>
              <View style={styles.traineeSelector}>
                {exercises.map((ex) => (
                  <TouchableOpacity
                    key={ex.id}
                    style={[
                      styles.traineeOption,
                      selectedExerciseId === ex.id && {
                        borderColor: theme.colors.champagne,
                        backgroundColor: '#1E232E',
                      },
                    ]}
                    onPress={() => setSelectedExerciseId(ex.id)}
                  >
                    <Text
                      variant="caption"
                      weight={selectedExerciseId === ex.id ? 'bold' : 'regular'}
                      color={selectedExerciseId === ex.id ? theme.colors.champagne : theme.colors.textPrimary}
                    >
                      {ex.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Order in Workout *"
                keyboardType="numeric"
                value={exerciseOrder}
                onChangeText={setExerciseOrder}
                placeholder="1"
              />

              {/* Dynamic Set Rows Manager */}
              <View style={{ marginTop: 12, marginBottom: 8 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <Text variant="bodySm" weight="bold">
                    Prescribed Sets ({prescribedSets.length})
                  </Text>
                  <Button
                    label="+ Add Set"
                    size="sm"
                    variant="outline"
                    onPress={handleAddSetRow}
                  />
                </View>

                {prescribedSets.map((set, idx) => (
                  <View
                    key={idx}
                    style={{
                      backgroundColor: theme.colors.surfaceElevated,
                      borderRadius: 8,
                      padding: 10,
                      marginBottom: 8,
                      borderColor: theme.colors.borderSubtle,
                      borderWidth: 1,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <Badge label={`Set #${set.setNumber}`} variant="champagne" size="sm" />
                      {prescribedSets.length > 1 && (
                        <TouchableOpacity
                          onPress={() => handleRemoveSetRow(idx)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                          style={{ padding: 4 }}
                        >
                          <Trash2 size={15} color={theme.colors.semantic.error} />
                        </TouchableOpacity>
                      )}
                    </View>

                    <View style={{ flexDirection: 'row', gap: 6 }}>
                      <View style={{ flex: 1 }}>
                        <Input
                          label="Min Reps"
                          keyboardType="numeric"
                          value={set.targetMinReps}
                          onChangeText={(val) =>
                            handleUpdateSetRow(idx, 'targetMinReps', val)
                          }
                          placeholder="8"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Input
                          label="Max Reps"
                          keyboardType="numeric"
                          value={set.targetMaxReps}
                          onChangeText={(val) =>
                            handleUpdateSetRow(idx, 'targetMaxReps', val)
                          }
                          placeholder="12"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Input
                          label="Weight (kg)"
                          keyboardType="decimal-pad"
                          value={set.targetWeightKg}
                          onChangeText={(val) =>
                            handleUpdateSetRow(idx, 'targetWeightKg', val)
                          }
                          placeholder="60"
                        />
                      </View>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowAddExerciseModal(false)}
                />
                <Button
                  label="Add to Day"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleAddExerciseToDay}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Create Custom Exercise Modal */}
      <Modal visible={showCreateExerciseModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Create Exercise
              </Text>
              <TouchableOpacity onPress={() => setShowCreateExerciseModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Exercise Name *"
                value={newExerciseName}
                onChangeText={setNewExerciseName}
                placeholder="e.g. Barbell Incline Bench Press"
              />
              <Input
                label="Instructions / Description"
                value={newExerciseDescription}
                onChangeText={setNewExerciseDescription}
                placeholder="Cues, setup instructions, tempo suggestions"
                multiline
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowCreateExerciseModal(false)}
                />
                <Button
                  label="Save Exercise"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleCreateExercise}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Edit Exercise Modal */}
      <Modal visible={showEditExerciseModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Edit Exercise
              </Text>
              <TouchableOpacity onPress={() => setShowEditExerciseModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Exercise Name *"
                value={editExerciseName}
                onChangeText={setEditExerciseName}
                placeholder="Exercise Name"
              />
              <Input
                label="Instructions / Description"
                value={editExerciseDescription}
                onChangeText={setEditExerciseDescription}
                placeholder="Cues, setup instructions, tempo"
                multiline
              />

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowEditExerciseModal(false)}
                />
                <Button
                  label="Update Exercise"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleSaveEditExercise}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Overload Recommendations & Plan Progress Modal */}
      <Modal visible={showOverloadModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { maxHeight: '85%' }]} elevated>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="h3" weight="bold">
                  Progressive Overload & Adherence
                </Text>
                <Text variant="caption" color={theme.colors.champagne}>
                  {selectedPlan?.name} • {selectedPlan?.traineeName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowOverloadModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            {loadingOverload ? (
              <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
            ) : (
              <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
                {/* Adherence Summary Card */}
                {planProgress && (
                  <View
                    style={{
                      backgroundColor: theme.colors.surfaceElevated,
                      padding: 12,
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text variant="bodySm" weight="bold">
                        Adherence Score
                      </Text>
                      <Badge
                        label={`${Math.round(planProgress.adherencePercentage)}%`}
                        variant={planProgress.adherencePercentage >= 75 ? 'success' : 'champagne'}
                        size="md"
                      />
                    </View>
                    <Text variant="caption" color={theme.colors.textMuted} style={{ marginTop: 6 }}>
                      Completed Sessions: {planProgress.completedSessionsCount} / {planProgress.expectedSessions} expected
                    </Text>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      Credited toward Adherence: {planProgress.sessionsCreditedTowardAdherence} (Extra: {planProgress.extraSessionsCount})
                    </Text>
                  </View>
                )}

                {/* Overload Recommendations List */}
                <Text variant="bodySm" weight="bold" color={theme.colors.champagne} style={{ marginBottom: 8 }}>
                  Set-by-Set Overload Recommendations
                </Text>

                {overloadRecs?.message ? (
                  <Text variant="caption" color={theme.colors.textMuted} style={{ marginBottom: 10 }}>
                    {overloadRecs.message}
                  </Text>
                ) : null}

                {(!overloadRecs?.recommendations || overloadRecs.recommendations.length === 0) ? (
                  <View style={{ paddingVertical: 16 }}>
                    <Text variant="caption" color={theme.colors.textMuted} align="center">
                      No overload recommendations generated yet. Athlete must record completed sessions.
                    </Text>
                  </View>
                ) : (
                  overloadRecs.recommendations.map((rec, idx) => (
                    <View
                      key={idx}
                      style={{
                        backgroundColor: theme.colors.surfaceElevated,
                        padding: 10,
                        borderRadius: 8,
                        marginBottom: 8,
                        borderColor: theme.colors.borderSubtle,
                        borderWidth: 1,
                      }}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text variant="bodySm" weight="bold">
                          {rec.exerciseName} - Set {rec.setNumber}
                        </Text>
                        <Badge
                          label={rec.recommendationStatus || 'Analysis'}
                          variant={
                            rec.recommendationStatus?.toLowerCase().includes('increase')
                              ? 'success'
                              : 'champagne'
                          }
                          size="sm"
                        />
                      </View>
                      <Text variant="caption" color={theme.colors.textMuted} style={{ marginTop: 2 }}>
                        Target: {rec.targetMinReps}-{rec.targetMaxReps} reps @ {rec.targetWeightKg} kg
                      </Text>
                      {rec.message ? (
                        <Text variant="caption" color={theme.colors.textPrimary} style={{ marginTop: 4 }}>
                          {rec.message}
                        </Text>
                      ) : null}
                    </View>
                  ))
                )}

                <Button
                  label="Close"
                  variant="outline"
                  size="md"
                  onPress={() => setShowOverloadModal(false)}
                  style={{ marginTop: 14 }}
                />
              </ScrollView>
            )}
          </Card>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  headerCard: {
    marginBottom: 4,
  },
  headerRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  tabSwitch: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plansContainer: {
    gap: 12,
  },
  exercisesContainer: {
    gap: 12,
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planCard: {
    padding: 12,
  },
  planHeader: {
    alignItems: 'center',
  },
  planDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#28303E',
  },
  daysHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dayItem: {
    backgroundColor: '#171B23',
    padding: 10,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#242B38',
  },
  dayTitleRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exercisesList: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#242B38',
    gap: 4,
  },
  exerciseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  exerciseCard: {
    padding: 12,
  },
  exerciseHeader: {
    alignItems: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 20,
    marginBottom: 10,
  },
  traineeSelector: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  traineeOption: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#343B46',
  },
});
