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
  Users,
  Activity,
  Flame,
  Utensils,
  Plus,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp,
  FileText,
  AlertCircle,
  Search,
  Trash2,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Badge, Button, Input } from '../../components/common';
import { coachApi } from '../../api/coachApi';
import { nutritionApi } from '../../api/nutritionApi';
import { CoachTraineeRelationshipDto } from '../../types/coach';
import {
  InBodyAssessmentResponseDto,
  CalculationResultDto,
  NutritionPlanResponseDto,
  FoodIntakeMealResponseDto,
  MealResponseDto,
} from '../../types/nutrition';

export const CoachTraineesView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { user } = useAuth();
  const coachId = user?.userId ? Number(user.userId) : 0;

  const [loading, setLoading] = useState(true);
  const [trainees, setTrainees] = useState<CoachTraineeRelationshipDto[]>([]);
  const [selectedTrainee, setSelectedTrainee] = useState<CoachTraineeRelationshipDto | null>(null);

  // Search query
  const [searchQuery, setSearchQuery] = useState('');

  // Athlete nutrition data
  const [assessments, setAssessments] = useState<InBodyAssessmentResponseDto[]>([]);
  const [calculations, setCalculations] = useState<CalculationResultDto[]>([]);
  const [plans, setPlans] = useState<NutritionPlanResponseDto[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  // Plan meals & foods state
  const [expandedPlanId, setExpandedPlanId] = useState<number | null>(null);
  const [planMealsMap, setPlanMealsMap] = useState<Record<number, MealResponseDto[]>>({});
  const [loadingPlanMeals, setLoadingPlanMeals] = useState<Record<number, boolean>>({});

  // Add food to meal modal state
  const [showAddFoodModal, setShowAddFoodModal] = useState(false);
  const [targetMealForFood, setTargetMealForFood] = useState<{
    planId: number;
    mealId: number;
    mealName: string;
  } | null>(null);
  const [foodName, setFoodName] = useState('');
  const [foodQty, setFoodQty] = useState('150');
  const [foodUnit, setFoodUnit] = useState('g');
  const [foodCalories, setFoodCalories] = useState('200');
  const [foodProtein, setFoodProtein] = useState('25');
  const [foodCarbs, setFoodCarbs] = useState('10');
  const [foodFat, setFoodFat] = useState('5');

  // Modals
  const [showInBodyModal, setShowInBodyModal] = useState(false);
  const [showCalcModal, setShowCalcModal] = useState(false);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [showIntakeModal, setShowIntakeModal] = useState(false);
  const [showAddPrescribedMealModal, setShowAddPrescribedMealModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Athlete Food Intake state
  const [intakeMeals, setIntakeMeals] = useState<FoodIntakeMealResponseDto[]>([]);
  const [loadingIntake, setLoadingIntake] = useState(false);

  // Prescribed Meal form state
  const [selectedPlanForMeal, setSelectedPlanForMeal] = useState<NutritionPlanResponseDto | null>(null);
  const [prescribedMealName, setPrescribedMealName] = useState('Breakfast (Pre-Workout)');
  const [prescribedMealTimeLabel, setPrescribedMealTimeLabel] = useState('08:00 AM');
  const [prescribedMealNotes, setPrescribedMealNotes] = useState('');
  const [prescribedFoodName, setPrescribedFoodName] = useState('Rolled Oats & Whey');
  const [prescribedFoodQty, setPrescribedFoodQty] = useState('100');
  const [prescribedFoodUnit, setPrescribedFoodUnit] = useState('g');
  const [prescribedFoodCals, setPrescribedFoodCals] = useState('380');
  const [prescribedFoodProtein, setPrescribedFoodProtein] = useState('32');
  const [prescribedFoodCarbs, setPrescribedFoodCarbs] = useState('54');
  const [prescribedFoodFat, setPrescribedFoodFat] = useState('6');

  // InBody Form state
  const [weightKg, setWeightKg] = useState('75.0');
  const [bodyFat, setBodyFat] = useState('18.0');
  const [muscleMass, setMuscleMass] = useState('34.0');
  const [bmrKcal, setBmrKcal] = useState('1700');

  // Calculation Form state
  const [activityFactor, setActivityFactor] = useState('1.5');
  const [goalAdjustment, setGoalAdjustment] = useState('-15');
  const [proteinFactor, setProteinFactor] = useState('2.0');
  const [fatFactor, setFatFactor] = useState('0.8');

  // Plan Form state
  const [targetCalories, setTargetCalories] = useState('2200');
  const [targetProtein, setTargetProtein] = useState('150');
  const [targetCarbs, setTargetCarbs] = useState('220');
  const [targetFat, setTargetFat] = useState('65');

  const loadTrainees = async () => {
    if (!coachId) return;
    setLoading(true);
    try {
      const data = await coachApi.getCoachTrainees(coachId);
      setTrainees(data);
    } catch {
      // Non-fatal fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrainees();
  }, [coachId]);

  const loadAthleteDetails = async (traineeId: number) => {
    setLoadingDetails(true);
    try {
      const [assRes, calcRes, plansRes] = await Promise.allSettled([
        nutritionApi.getAssessments(traineeId),
        nutritionApi.getCalculations(traineeId),
        nutritionApi.getPlans(traineeId),
      ]);

      if (assRes.status === 'fulfilled') setAssessments(assRes.value);
      if (calcRes.status === 'fulfilled') setCalculations(calcRes.value);
      if (plansRes.status === 'fulfilled') setPlans(plansRes.value);
    } catch {
      // Non-fatal
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSelectTrainee = (trainee: CoachTraineeRelationshipDto) => {
    if (selectedTrainee?.id === trainee.id) {
      setSelectedTrainee(null);
    } else {
      setSelectedTrainee(trainee);
      loadAthleteDetails(trainee.traineeId);
    }
  };

  // Submit InBody Assessment
  const handleSaveInBody = async () => {
    if (!selectedTrainee) return;
    const w = parseFloat(weightKg);
    if (!w || isNaN(w)) {
      Alert.alert('Validation Error', 'Weight (kg) is required.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.recordInBodyAssessment(selectedTrainee.traineeId, {
        weightKg: w,
        bodyFatPercentage: parseFloat(bodyFat) || undefined,
        skeletalMuscleMassKg: parseFloat(muscleMass) || undefined,
        deviceReportedBmrKcal: parseFloat(bmrKcal) || undefined,
        measuredAtUtc: new Date().toISOString(),
      });
      setShowInBodyModal(false);
      Alert.alert('Success', 'InBody assessment recorded successfully.');
      loadAthleteDetails(selectedTrainee.traineeId);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to record InBody assessment.');
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Calculation
  const handleCalculateNutrition = async () => {
    if (!selectedTrainee) return;
    if (assessments.length === 0) {
      Alert.alert('Required', 'Record an InBody assessment first before calculating nutrition.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.calculateNutrition(selectedTrainee.traineeId, {
        inBodyAssessmentId: assessments[0].id,
        activityFactor: parseFloat(activityFactor) || 1.5,
        goalAdjustmentPercent: parseFloat(goalAdjustment) || 0,
        proteinFactorGPerKg: parseFloat(proteinFactor) || 2.0,
        fatFactorGPerKg: parseFloat(fatFactor) || 0.8,
        proceedWithStaleAssessment: true,
      });
      setShowCalcModal(false);
      Alert.alert('Success', 'Nutrition targets calculated successfully.');
      loadAthleteDetails(selectedTrainee.traineeId);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to calculate nutrition.');
    } finally {
      setActionLoading(false);
    }
  };

  // Confirm Calculation
  const handleConfirmCalculation = async (calcId: number) => {
    if (!selectedTrainee) return;
    setActionLoading(true);
    try {
      await coachApi.confirmCalculation(calcId);
      Alert.alert('Confirmed', 'Nutrition calculation confirmed.');
      loadAthleteDetails(selectedTrainee.traineeId);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to confirm calculation.');
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Nutrition Plan
  const handleCreateNutritionPlan = async () => {
    if (!selectedTrainee) return;
    const calories = parseFloat(targetCalories);
    if (!calories || isNaN(calories)) {
      Alert.alert('Validation Error', 'Target calories must be greater than 0.');
      return;
    }
    setActionLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const latestConfirmedCalc = calculations.find((c) => c.isConfirmed);

      if (latestConfirmedCalc) {
        // Calculation-based plan inherits confirmed calculation targets
        await coachApi.createNutritionPlan(selectedTrainee.traineeId, {
          startDate: today,
          nutritionCalculationId: latestConfirmedCalc.id,
        });
      } else {
        // Manual target plan
        await coachApi.createNutritionPlan(selectedTrainee.traineeId, {
          startDate: today,
          targetCalories: calories,
          proteinGrams: parseFloat(targetProtein) || 150,
          fatGrams: parseFloat(targetFat) || 60,
          carbohydrateGrams: parseFloat(targetCarbs) || 200,
        });
      }
      setShowPlanModal(false);
      Alert.alert('Success', 'Nutrition plan prescribed successfully.');
      loadAthleteDetails(selectedTrainee.traineeId);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create nutrition plan.');
    } finally {
      setActionLoading(false);
    }
  };

  // View Athlete Food Intake
  const handleViewFoodIntake = async (traineeId: number) => {
    setShowIntakeModal(true);
    setLoadingIntake(true);
    try {
      const data = await coachApi.getTraineeFoodIntake(traineeId);
      setIntakeMeals(data);
    } catch {
      // Non-fatal
    } finally {
      setLoadingIntake(false);
    }
  };

  // Change Nutrition Plan Status (Activate or Cancel)
  const handleChangePlanStatus = async (planId: number, action: 'activate' | 'cancel') => {
    if (!selectedTrainee) return;
    setActionLoading(true);
    try {
      await coachApi.changeNutritionPlanStatus(planId, action);
      Alert.alert(
        'Success',
        `Nutrition plan marked as ${action === 'activate' ? 'Active' : 'Cancelled'}.`
      );
      loadAthleteDetails(selectedTrainee.traineeId);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update plan status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Add Prescribed Meal & Food
  const handleAddPrescribedMeal = async () => {
    if (!selectedPlanForMeal || !prescribedMealName.trim()) {
      Alert.alert('Required', 'Please enter a meal name.');
      return;
    }
    setActionLoading(true);
    try {
      const createdMeal = await coachApi.createPrescribedMeal(selectedPlanForMeal.id, {
        name: prescribedMealName.trim(),
        timeLabel: prescribedMealTimeLabel.trim() || undefined,
        notes: prescribedMealNotes.trim() || undefined,
        sortOrder: 1,
      });

      if (prescribedFoodName.trim()) {
        await coachApi.addFoodToMeal(createdMeal.id, {
          foodName: prescribedFoodName.trim(),
          quantity: parseFloat(prescribedFoodQty) || 100,
          unit: prescribedFoodUnit.trim() || 'g',
          calories: parseFloat(prescribedFoodCals) || 0,
          proteinGrams: parseFloat(prescribedFoodProtein) || 0,
          carbohydrateGrams: parseFloat(prescribedFoodCarbs) || 0,
          fatGrams: parseFloat(prescribedFoodFat) || 0,
        });
      }

      setShowAddPrescribedMealModal(false);
      setPrescribedMealName('');
      setPrescribedMealTimeLabel('');
      setPrescribedMealNotes('');
      setPrescribedFoodName('');
      Alert.alert('Success', 'Prescribed meal added to nutrition plan.');
      if (selectedTrainee) {
        loadAthleteDetails(selectedTrainee.traineeId);
        if (selectedPlanForMeal) {
          loadPlanMeals(selectedPlanForMeal.id);
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to add prescribed meal.');
    } finally {
      setActionLoading(false);
    }
  };

  // Plan Meals & Foods Handlers
  const loadPlanMeals = async (planId: number) => {
    setLoadingPlanMeals((prev) => ({ ...prev, [planId]: true }));
    try {
      const data = await nutritionApi.getPlanMeals(planId);
      setPlanMealsMap((prev) => ({ ...prev, [planId]: data }));
    } catch {
      // Non-fatal
    } finally {
      setLoadingPlanMeals((prev) => ({ ...prev, [planId]: false }));
    }
  };

  const handleTogglePlanMeals = (planId: number) => {
    if (expandedPlanId === planId) {
      setExpandedPlanId(null);
    } else {
      setExpandedPlanId(planId);
      if (!planMealsMap[planId]) {
        loadPlanMeals(planId);
      }
    }
  };

  const handleDeleteMeal = async (planId: number, mealId: number) => {
    Alert.alert('Delete Meal', 'Are you sure you want to remove this meal template?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            await coachApi.deletePrescribedMeal(planId, mealId);
            await loadPlanMeals(planId);
            Alert.alert('Deleted', 'Meal template removed.');
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.message || 'Failed to delete meal.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleDeleteFood = async (planId: number, mealId: number, foodId: number) => {
    Alert.alert('Delete Food Item', 'Are you sure you want to remove this food item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setActionLoading(true);
          try {
            await coachApi.deleteFoodFromMeal(mealId, foodId);
            await loadPlanMeals(planId);
            Alert.alert('Deleted', 'Food item removed.');
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.message || 'Failed to remove food item.');
          } finally {
            setActionLoading(false);
          }
        },
      },
    ]);
  };

  const handleOpenAddFood = (planId: number, meal: MealResponseDto) => {
    setTargetMealForFood({
      planId,
      mealId: meal.id,
      mealName: meal.name,
    });
    setFoodName('');
    setFoodQty('150');
    setFoodUnit('g');
    setFoodCalories('200');
    setFoodProtein('25');
    setFoodCarbs('10');
    setFoodFat('5');
    setShowAddFoodModal(true);
  };

  const handleAddFoodSubmit = async () => {
    if (!targetMealForFood || !foodName.trim()) {
      Alert.alert('Validation Error', 'Please enter a food item name.');
      return;
    }
    setActionLoading(true);
    try {
      await coachApi.addFoodToMeal(targetMealForFood.mealId, {
        foodName: foodName.trim(),
        quantity: parseFloat(foodQty) || 100,
        unit: foodUnit.trim() || 'g',
        calories: parseFloat(foodCalories) || 0,
        proteinGrams: parseFloat(foodProtein) || 0,
        carbohydrateGrams: parseFloat(foodCarbs) || 0,
        fatGrams: parseFloat(foodFat) || 0,
      });
      setShowAddFoodModal(false);
      await loadPlanMeals(targetMealForFood.planId);
      Alert.alert('Success', 'Food item added to meal.');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to add food item.');
    } finally {
      setActionLoading(false);
    }
  };

  const filteredTrainees = trainees.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (t.traineeName && t.traineeName.toLowerCase().includes(q)) ||
      (t.traineeEmail && t.traineeEmail.toLowerCase().includes(q))
    );
  });


  return (
    <View style={styles.container}>
      <Card style={styles.headerCard}>
        <View
          style={[
            styles.headerRow,
            { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text variant="h2" weight="bold">
              Assigned Athletes
            </Text>
            <Text variant="caption" color={theme.colors.textMuted}>
              Manage athlete profiles, InBody tracking, and nutrition plans
            </Text>
          </View>
          <Badge label={`${trainees.length} Active`} variant="champagne" size="sm" />
        </View>

        {/* Search Input */}
        <View style={{ marginTop: 12 }}>
          <Input
            placeholder="Search athletes by name or email..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </Card>

      {loading ? (
        <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
      ) : filteredTrainees.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Users size={36} color={theme.colors.textMuted} />
          <Text variant="body" weight="semibold" style={{ marginTop: 8 }}>
            {searchQuery ? 'No Athletes Found' : 'No Athletes Assigned'}
          </Text>
          <Text variant="caption" color={theme.colors.textMuted} style={{ textAlign: 'center' }}>
            {searchQuery
              ? 'Try adjusting your search criteria.'
              : 'Check the Requests tab to review and accept incoming trainee requests.'}
          </Text>
        </Card>
      ) : (
        filteredTrainees.map((trainee) => {
          const isSelected = selectedTrainee?.id === trainee.id;
          return (
            <Card
              key={trainee.id}
              style={[
                styles.traineeCard,
                isSelected && { borderColor: theme.colors.champagne },
              ]}
            >
              <TouchableOpacity
                onPress={() => handleSelectTrainee(trainee)}
                activeOpacity={0.7}
                style={[
                  styles.traineeHeader,
                  { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                ]}
              >
                <View style={styles.avatar}>
                  <Text variant="body" weight="bold" color={theme.colors.champagne}>
                    {trainee.traineeName.charAt(0).toUpperCase()}
                  </Text>
                </View>
                <View style={{ flex: 1, marginHorizontal: 12 }}>
                  <Text variant="body" weight="bold">
                    {trainee.traineeName}
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    {trainee.traineeEmail}
                  </Text>
                  <Text variant="caption" color={theme.colors.textMuted}>
                    Started: {new Date(trainee.startedAtUtc).toLocaleDateString()}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Badge label="Active" variant="success" size="sm" />
                  {isSelected ? (
                    <ChevronUp size={18} color={theme.colors.champagne} />
                  ) : (
                    <ChevronDown size={18} color={theme.colors.textMuted} />
                  )}
                </View>
              </TouchableOpacity>

              {/* Expanded Athlete Detail Section */}
              {isSelected && (
                <View style={styles.detailsContainer}>
                  {loadingDetails ? (
                    <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 16 }} />
                  ) : (
                    <>
                      {/* Action Buttons Bar */}
                      <View
                        style={[
                          styles.actionButtonsBar,
                          { flexDirection: theme.isRTL ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: 6 },
                        ]}
                      >
                        <Button
                          label="InBody"
                          size="sm"
                          variant="secondary"
                          icon={<Activity size={14} color={theme.colors.champagne} />}
                          onPress={() => setShowInBodyModal(true)}
                          style={{ flex: 1, minWidth: 80 }}
                        />
                        <Button
                          label="Calculate"
                          size="sm"
                          variant="secondary"
                          icon={<Flame size={14} color={theme.colors.champagne} />}
                          onPress={() => setShowCalcModal(true)}
                          style={{ flex: 1, minWidth: 90 }}
                        />
                        <Button
                          label="Plan"
                          size="sm"
                          variant="primary"
                          icon={<Utensils size={14} color="#090B10" />}
                          onPress={() => setShowPlanModal(true)}
                          style={{ flex: 1, minWidth: 70 }}
                        />
                        <Button
                          label="Intake Log"
                          size="sm"
                          variant="outline"
                          icon={<FileText size={14} color={theme.colors.champagne} />}
                          onPress={() => handleViewFoodIntake(trainee.traineeId)}
                          style={{ flex: 1, minWidth: 100 }}
                        />
                      </View>

                      {/* InBody Assessments Preview */}
                      <View style={styles.subSection}>
                        <Text variant="bodySm" weight="bold" color={theme.colors.champagne}>
                          InBody Assessments ({assessments.length})
                        </Text>
                        {assessments.length === 0 ? (
                          <Text variant="caption" color={theme.colors.textMuted}>
                            No InBody assessments on record. Log an assessment above.
                          </Text>
                        ) : (
                          assessments.slice(0, 2).map((a) => (
                            <View
                              key={a.id}
                              style={[
                                styles.subItemRow,
                                {
                                  borderColor: theme.colors.borderSubtle,
                                  flexDirection: theme.isRTL ? 'row-reverse' : 'row',
                                },
                              ]}
                            >
                              <View>
                                <Text variant="bodySm" weight="semibold">
                                  {a.weightKg} kg {a.bodyFatPercentage ? `• ${a.bodyFatPercentage}% Fat` : ''}
                                </Text>
                                <Text variant="caption" color={theme.colors.textMuted}>
                                  {new Date(a.measuredAtUtc).toLocaleDateString()}
                                </Text>
                              </View>
                              {a.deviceReportedBmrKcal && (
                                <Badge label={`BMR: ${a.deviceReportedBmrKcal} kcal`} variant="default" size="sm" />
                              )}
                            </View>
                          ))
                        )}
                      </View>

                      {/* Calculations Preview */}
                      <View style={styles.subSection}>
                        <Text variant="bodySm" weight="bold" color={theme.colors.champagne}>
                          Nutrition Calculations ({calculations.length})
                        </Text>
                        {calculations.length === 0 ? (
                          <Text variant="caption" color={theme.colors.textMuted}>
                            No target calculations generated yet.
                          </Text>
                        ) : (
                          calculations.slice(0, 2).map((c) => (
                            <View
                              key={c.id}
                              style={[
                                styles.subItemRow,
                                {
                                  borderColor: theme.colors.borderSubtle,
                                  flexDirection: theme.isRTL ? 'row-reverse' : 'row',
                                },
                              ]}
                            >
                              <View style={{ flex: 1 }}>
                                <Text variant="bodySm" weight="semibold">
                                  Target: {c.targetCalories} kcal (TDEE: {c.tdeeKcal})
                                </Text>
                                <Text variant="caption" color={theme.colors.textMuted}>
                                  P: {c.proteinGrams}g • F: {c.fatGrams}g • C: {c.carbohydrateGrams}g
                                </Text>
                              </View>
                              {c.isConfirmed ? (
                                <Badge label="Confirmed" variant="success" size="sm" />
                              ) : (
                                <Button
                                  label="Confirm"
                                  size="sm"
                                  variant="outline"
                                  loading={actionLoading}
                                  onPress={() => handleConfirmCalculation(c.id)}
                                />
                              )}
                            </View>
                          ))
                        )}
                      </View>

                      {/* Nutrition Plans Preview */}
                      <View style={styles.subSection}>
                        <Text variant="bodySm" weight="bold" color={theme.colors.champagne}>
                          Prescribed Nutrition Plans ({plans.length})
                        </Text>
                        {plans.length === 0 ? (
                          <Text variant="caption" color={theme.colors.textMuted}>
                            No nutrition plan active.
                          </Text>
                        ) : (
                          plans.map((p) => {
                            const isActive = p.status === 'Active' || p.isCurrentlyValid;
                            return (
                              <View
                                key={p.id}
                                style={[
                                  styles.subItemRow,
                                  {
                                    borderColor: theme.colors.borderSubtle,
                                    flexDirection: 'column',
                                    alignItems: 'stretch',
                                    gap: 6,
                                  },
                                ]}
                              >
                                <View
                                  style={{
                                    flexDirection: theme.isRTL ? 'row-reverse' : 'row',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                  }}
                                >
                                  <View>
                                    <Text variant="bodySm" weight="semibold">
                                      {p.targetCalories} kcal Plan (P:{p.proteinGrams}g, C:{p.carbohydrateGrams}g, F:{p.fatGrams}g)
                                    </Text>
                                    <Text variant="caption" color={theme.colors.textMuted}>
                                      Start: {p.startDate} • Status: {p.status}
                                    </Text>
                                  </View>
                                  <Badge
                                    label={isActive ? 'Active' : p.status}
                                    variant={isActive ? 'success' : 'default'}
                                    size="sm"
                                  />
                                </View>

                                <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
                                  <Button
                                    label={expandedPlanId === p.id ? 'Hide Meals' : 'Meals & Foods'}
                                    size="sm"
                                    variant="secondary"
                                    icon={
                                      expandedPlanId === p.id ? (
                                        <ChevronUp size={12} color={theme.colors.champagne} />
                                      ) : (
                                        <ChevronDown size={12} color={theme.colors.champagne} />
                                      )
                                    }
                                    onPress={() => handleTogglePlanMeals(p.id)}
                                    style={{ flex: 1.2 }}
                                  />
                                  <Button
                                    label="Add Meal"
                                    size="sm"
                                    variant="outline"
                                    icon={<Plus size={12} color={theme.colors.champagne} />}
                                    onPress={() => {
                                      setSelectedPlanForMeal(p);
                                      setShowAddPrescribedMealModal(true);
                                    }}
                                    style={{ flex: 1 }}
                                  />
                                  {!isActive ? (
                                    <Button
                                      label="Activate"
                                      size="sm"
                                      variant="secondary"
                                      loading={actionLoading}
                                      onPress={() => handleChangePlanStatus(p.id, 'activate')}
                                      style={{ flex: 1 }}
                                    />
                                  ) : (
                                    <Button
                                      label="Cancel"
                                      size="sm"
                                      variant="ghost"
                                      loading={actionLoading}
                                      onPress={() => handleChangePlanStatus(p.id, 'cancel')}
                                      style={{ flex: 1 }}
                                    />
                                  )}
                                </View>

                                {/* Expanded Meals & Foods List for this Plan */}
                                {expandedPlanId === p.id && (
                                  <View style={styles.mealsContainer}>
                                    {loadingPlanMeals[p.id] ? (
                                      <ActivityIndicator
                                        color={theme.colors.champagne}
                                        style={{ marginVertical: 8 }}
                                      />
                                    ) : !planMealsMap[p.id] || planMealsMap[p.id].length === 0 ? (
                                      <Text
                                        variant="caption"
                                        color={theme.colors.textMuted}
                                        style={{ marginVertical: 6, fontStyle: 'italic' }}
                                      >
                                        No meals prescribed yet. Tap "Add Meal" to prescribe meals.
                                      </Text>
                                    ) : (
                                      planMealsMap[p.id].map((meal) => (
                                        <View
                                          key={meal.id}
                                          style={[
                                            styles.mealCard,
                                            {
                                              backgroundColor: theme.colors.surfaceMain,
                                              borderColor: theme.colors.borderSubtle,
                                            },
                                          ]}
                                        >
                                          {/* Meal Header */}
                                          <View
                                            style={[
                                              styles.mealHeader,
                                              { flexDirection: theme.isRTL ? 'row-reverse' : 'row' },
                                            ]}
                                          >
                                            <View style={{ flex: 1 }}>
                                              <View
                                                style={{
                                                  flexDirection: 'row',
                                                  alignItems: 'center',
                                                  gap: 6,
                                                }}
                                              >
                                                <Text variant="bodySm" weight="bold">
                                                  {meal.name}
                                                </Text>
                                                {meal.timeLabel && (
                                                  <Badge
                                                    label={meal.timeLabel}
                                                    variant="default"
                                                    size="sm"
                                                  />
                                                )}
                                              </View>
                                              {meal.notes ? (
                                                <Text
                                                  variant="caption"
                                                  color={theme.colors.textMuted}
                                                  style={{ marginTop: 2 }}
                                                >
                                                  {meal.notes}
                                                </Text>
                                              ) : null}
                                            </View>
                                            <TouchableOpacity
                                              onPress={() => handleDeleteMeal(p.id, meal.id)}
                                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                                              style={{ padding: 4 }}
                                            >
                                              <Trash2 size={16} color={theme.colors.semantic.error} />
                                            </TouchableOpacity>
                                          </View>

                                          {/* Foods List */}
                                          <View style={{ marginTop: 6, gap: 4 }}>
                                            {(!meal.foods || meal.foods.length === 0) ? (
                                              <Text
                                                variant="caption"
                                                color={theme.colors.textMuted}
                                                style={{ fontStyle: 'italic' }}
                                              >
                                                No foods in this meal yet.
                                              </Text>
                                            ) : (
                                              meal.foods.map((food) => (
                                                <View
                                                  key={food.id}
                                                  style={[
                                                    styles.foodRow,
                                                    {
                                                      borderColor: theme.colors.borderSubtle,
                                                      flexDirection: theme.isRTL
                                                        ? 'row-reverse'
                                                        : 'row',
                                                    },
                                                  ]}
                                                >
                                                  <View style={{ flex: 1 }}>
                                                    <Text variant="caption" weight="bold">
                                                      {food.foodName} — {food.quantity}
                                                      {food.unit} ({food.calories} kcal)
                                                    </Text>
                                                    <Text
                                                      variant="caption"
                                                      color={theme.colors.textMuted}
                                                    >
                                                      P:{food.proteinGrams}g • C:
                                                      {food.carbohydrateGrams}g • F:
                                                      {food.fatGrams}g
                                                    </Text>
                                                  </View>
                                                  <TouchableOpacity
                                                    onPress={() =>
                                                      handleDeleteFood(p.id, meal.id, food.id)
                                                    }
                                                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                                                    style={{ padding: 4 }}
                                                  >
                                                    <Trash2 size={14} color={theme.colors.semantic.error} />
                                                  </TouchableOpacity>
                                                </View>
                                              ))
                                            )}
                                          </View>

                                          {/* Add Food Button */}
                                          <Button
                                            label="Add Food Item"
                                            size="sm"
                                            variant="ghost"
                                            icon={<Plus size={12} color={theme.colors.champagne} />}
                                            onPress={() => handleOpenAddFood(p.id, meal)}
                                            style={{ marginTop: 6, alignSelf: 'flex-start' }}
                                          />
                                        </View>
                                      ))
                                    )}
                                  </View>
                                )}
                              </View>
                            );
                          })
                        )}
                      </View>
                    </>
                  )}
                </View>
              )}
            </Card>
          );
        })
      )}

      {/* Record InBody Modal */}
      <Modal visible={showInBodyModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Record InBody Assessment
              </Text>
              <TouchableOpacity onPress={() => setShowInBodyModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Weight (kg) *"
                keyboardType="decimal-pad"
                value={weightKg}
                onChangeText={setWeightKg}
                placeholder="75.0"
              />
              <Input
                label="Body Fat (%)"
                keyboardType="decimal-pad"
                value={bodyFat}
                onChangeText={setBodyFat}
                placeholder="18.0"
              />
              <Input
                label="Skeletal Muscle Mass (kg)"
                keyboardType="decimal-pad"
                value={muscleMass}
                onChangeText={setMuscleMass}
                placeholder="34.0"
              />
              <Input
                label="Device Reported BMR (kcal)"
                keyboardType="decimal-pad"
                value={bmrKcal}
                onChangeText={setBmrKcal}
                placeholder="1700"
              />
              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowInBodyModal(false)}
                />
                <Button
                  label="Save Assessment"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleSaveInBody}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Nutrition Calculation Modal */}
      <Modal visible={showCalcModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Calculate Nutrition Targets
              </Text>
              <TouchableOpacity onPress={() => setShowCalcModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Activity Factor (1.2 - 1.9)"
                keyboardType="decimal-pad"
                value={activityFactor}
                onChangeText={setActivityFactor}
                placeholder="1.55"
                helperText="1.2 Sedentary, 1.55 Moderate, 1.725 Very Active"
              />
              <Input
                label="Goal Adjustment % (-30 to +30)"
                keyboardType="decimal-pad"
                value={goalAdjustment}
                onChangeText={setGoalAdjustment}
                placeholder="-15"
                helperText="-15% Deficit, 0% Maintenance, +10% Surplus"
              />
              <Input
                label="Protein Factor (g/kg, 1.0 - 3.0)"
                keyboardType="decimal-pad"
                value={proteinFactor}
                onChangeText={setProteinFactor}
                placeholder="2.0"
              />
              <Input
                label="Fat Factor (g/kg, 0.3 - 2.0)"
                keyboardType="decimal-pad"
                value={fatFactor}
                onChangeText={setFatFactor}
                placeholder="0.8"
              />
              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowCalcModal(false)}
                />
                <Button
                  label="Run Calculation"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleCalculateNutrition}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Prescribe Nutrition Plan Modal */}
      <Modal visible={showPlanModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={styles.modalCard} elevated>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                Prescribe Nutrition Plan
              </Text>
              <TouchableOpacity onPress={() => setShowPlanModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>
            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Target Calories (kcal) *"
                keyboardType="decimal-pad"
                value={targetCalories}
                onChangeText={setTargetCalories}
                placeholder="2200"
              />
              <Input
                label="Protein (grams)"
                keyboardType="decimal-pad"
                value={targetProtein}
                onChangeText={setTargetProtein}
                placeholder="150"
              />
              <Input
                label="Carbohydrates (grams)"
                keyboardType="decimal-pad"
                value={targetCarbs}
                onChangeText={setTargetCarbs}
                placeholder="220"
              />
              <Input
                label="Fat (grams)"
                keyboardType="decimal-pad"
                value={targetFat}
                onChangeText={setTargetFat}
                placeholder="65"
              />
              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowPlanModal(false)}
                />
                <Button
                  label="Create Plan"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleCreateNutritionPlan}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Athlete Food Intake Inspector Modal */}
      <Modal visible={showIntakeModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { maxHeight: '85%' }]} elevated>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="h3" weight="bold">
                  Logged Food Intake
                </Text>
                <Text variant="caption" color={theme.colors.champagne}>
                  Athlete: {selectedTrainee?.traineeName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowIntakeModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            {loadingIntake ? (
              <ActivityIndicator color={theme.colors.champagne} style={{ marginVertical: 30 }} />
            ) : (
              <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
                {intakeMeals.length === 0 ? (
                  <View style={{ paddingVertical: 20 }}>
                    <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                      No food intake meals logged yet by this athlete.
                    </Text>
                  </View>
                ) : (
                  intakeMeals.map((meal) => {
                    const totalCals = meal.foods?.reduce((acc, f) => acc + (f.calories || 0), 0) || 0;
                    const totalProtein = meal.foods?.reduce((acc, f) => acc + (f.proteinGrams || 0), 0) || 0;
                    const totalCarbs = meal.foods?.reduce((acc, f) => acc + (f.carbohydrateGrams || 0), 0) || 0;
                    const totalFat = meal.foods?.reduce((acc, f) => acc + (f.fatGrams || 0), 0) || 0;

                    return (
                      <View
                        key={meal.id}
                        style={{
                          backgroundColor: theme.colors.surfaceElevated,
                          padding: 12,
                          borderRadius: 8,
                          marginBottom: 10,
                          borderColor: theme.colors.borderSubtle,
                          borderWidth: 1,
                        }}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text variant="bodySm" weight="bold">
                            {meal.mealNameSnapshot}
                          </Text>
                          <Badge label={`${Math.round(totalCals)} kcal`} variant="champagne" size="sm" />
                        </View>
                        <Text variant="caption" color={theme.colors.textMuted} style={{ marginTop: 2 }}>
                          {new Date(meal.consumedAtUtc).toLocaleDateString()} at{' '}
                          {new Date(meal.consumedAtUtc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </Text>
                        <Text variant="caption" color={theme.colors.champagne} style={{ marginTop: 2 }}>
                          P: {totalProtein}g • C: {totalCarbs}g • F: {totalFat}g
                        </Text>

                        {/* Foods breakdown */}
                        {meal.foods && meal.foods.length > 0 && (
                          <View style={{ marginTop: 6, borderTopWidth: 1, borderTopColor: theme.colors.borderSubtle, paddingTop: 6 }}>
                            {meal.foods.map((food) => (
                              <Text key={food.id} variant="caption" color={theme.colors.textPrimary}>
                                • {food.foodNameSnapshot} ({food.quantity}{food.unit}): {food.calories} kcal [P:{food.proteinGrams}g, C:{food.carbohydrateGrams}g, F:{food.fatGrams}g]
                              </Text>
                            ))}
                          </View>
                        )}
                      </View>
                    );
                  })
                )}

                <Button
                  label="Close"
                  variant="outline"
                  size="md"
                  onPress={() => setShowIntakeModal(false)}
                  style={{ marginTop: 10 }}
                />
              </ScrollView>
            )}
          </Card>
        </View>
      </Modal>

      {/* Add Prescribed Meal Modal */}
      <Modal visible={showAddPrescribedMealModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { maxHeight: '85%' }]} elevated>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="h3" weight="bold">
                  Add Prescribed Meal
                </Text>
                <Text variant="caption" color={theme.colors.champagne}>
                  Plan #{selectedPlanForMeal?.id} ({selectedPlanForMeal?.targetCalories} kcal)
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowAddPrescribedMealModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Meal Name *"
                value={prescribedMealName}
                onChangeText={setPrescribedMealName}
                placeholder="e.g. Breakfast, Post-Workout"
              />
              <Input
                label="Time Label"
                value={prescribedMealTimeLabel}
                onChangeText={setPrescribedMealTimeLabel}
                placeholder="08:00 AM"
              />
              <Input
                label="Notes / Preparation Instructions"
                value={prescribedMealNotes}
                onChangeText={setPrescribedMealNotes}
                placeholder="Optional recipe notes or guidelines"
              />

              <Text variant="bodySm" weight="bold" color={theme.colors.champagne} style={{ marginTop: 8, marginBottom: 4 }}>
                Initial Food Item
              </Text>
              <Input
                label="Food Name *"
                value={prescribedFoodName}
                onChangeText={setPrescribedFoodName}
                placeholder="e.g. Oatmeal with Whey"
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Quantity"
                    keyboardType="numeric"
                    value={prescribedFoodQty}
                    onChangeText={setPrescribedFoodQty}
                    placeholder="100"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Unit"
                    value={prescribedFoodUnit}
                    onChangeText={setPrescribedFoodUnit}
                    placeholder="g / scoops"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Calories"
                    keyboardType="numeric"
                    value={prescribedFoodCals}
                    onChangeText={setPrescribedFoodCals}
                    placeholder="350"
                  />
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Protein (g)"
                    keyboardType="numeric"
                    value={prescribedFoodProtein}
                    onChangeText={setPrescribedFoodProtein}
                    placeholder="30"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Carbs (g)"
                    keyboardType="numeric"
                    value={prescribedFoodCarbs}
                    onChangeText={setPrescribedFoodCarbs}
                    placeholder="45"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Fat (g)"
                    keyboardType="numeric"
                    value={prescribedFoodFat}
                    onChangeText={setPrescribedFoodFat}
                    placeholder="6"
                  />
                </View>
              </View>

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowAddPrescribedMealModal(false)}
                />
                <Button
                  label="Save Meal"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleAddPrescribedMeal}
                />
              </View>
            </ScrollView>
          </Card>
        </View>
      </Modal>

      {/* Add Food to Meal Modal */}
      <Modal visible={showAddFoodModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <Card style={[styles.modalCard, { maxHeight: '85%' }]} elevated>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text variant="h3" weight="bold">
                  Add Food Item
                </Text>
                <Text variant="caption" color={theme.colors.champagne}>
                  Meal: {targetMealForFood?.mealName}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowAddFoodModal(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView nestedScrollEnabled={true} showsVerticalScrollIndicator={false}>
              <Input
                label="Food Name *"
                value={foodName}
                onChangeText={setFoodName}
                placeholder="e.g. Chicken Breast"
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Quantity *"
                    keyboardType="numeric"
                    value={foodQty}
                    onChangeText={setFoodQty}
                    placeholder="150"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Unit *"
                    value={foodUnit}
                    onChangeText={setFoodUnit}
                    placeholder="g / ml / pcs"
                  />
                </View>
              </View>

              <Input
                label="Calories (kcal) *"
                keyboardType="numeric"
                value={foodCalories}
                onChangeText={setFoodCalories}
                placeholder="200"
              />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Protein (g)"
                    keyboardType="numeric"
                    value={foodProtein}
                    onChangeText={setFoodProtein}
                    placeholder="25"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Carbs (g)"
                    keyboardType="numeric"
                    value={foodCarbs}
                    onChangeText={setFoodCarbs}
                    placeholder="10"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Fat (g)"
                    keyboardType="numeric"
                    value={foodFat}
                    onChangeText={setFoodFat}
                    placeholder="5"
                  />
                </View>
              </View>

              <View style={styles.modalActions}>
                <Button
                  label="Cancel"
                  variant="ghost"
                  onPress={() => setShowAddFoodModal(false)}
                />
                <Button
                  label="Add Food"
                  variant="primary"
                  loading={actionLoading}
                  onPress={handleAddFoodSubmit}
                />
              </View>
            </ScrollView>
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
  },
  emptyCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  traineeCard: {
    padding: 12,
  },
  traineeHeader: {
    alignItems: 'center',
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E232E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#28303E',
    gap: 16,
  },
  actionButtonsBar: {
    gap: 8,
    flexWrap: 'wrap',
  },
  subSection: {
    gap: 8,
  },
  subItemRow: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mealsContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#28303E',
    gap: 8,
  },
  mealCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 4,
  },
  mealHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  foodRow: {
    borderTopWidth: 1,
    paddingTop: 4,
    justifyContent: 'space-between',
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
});
