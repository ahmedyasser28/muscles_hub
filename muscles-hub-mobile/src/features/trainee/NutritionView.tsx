import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Utensils,
  Trash2,
  Scale,
} from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAuth } from '../../context/AuthContext';
import { Text, Card, Button, Badge } from '../../components/common';
import { nutritionApi } from '../../api/nutritionApi';

export const NutritionView: React.FC = () => {
  const { t } = useTranslation();
  const theme = useTheme();
  const { isRTL } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.userId || 0;

  const [segment, setSegment] = useState<'intake' | 'plan' | 'inbody'>('intake');

  // Intake Form State
  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [selectedPlannedMealId, setSelectedPlannedMealId] = useState<number | null>(null);
  const [mealName, setMealName] = useState('');
  const [mealNotes, setMealNotes] = useState('');

  // Food Form State
  const [activeMealIdForFood, setActiveMealIdForFood] = useState<number | null>(null);
  const [foodName, setFoodName] = useState('');
  const [quantity, setQuantity] = useState('100');
  const [unit, setUnit] = useState('g');
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fat, setFat] = useState('');

  // 1. Fetch Plans
  const { data: plans = [] } = useQuery({
    queryKey: ['nutritionPlans', userId],
    queryFn: () => nutritionApi.getPlans(userId),
    enabled: !!userId,
  });

  const activePlan =
    plans.find((p) => p.status === 'Active') || (plans.length > 0 ? plans[0] : null);

  // 2. Fetch Plan Meals
  const { data: planMeals = [] } = useQuery({
    queryKey: ['planMeals', activePlan?.id],
    queryFn: () => (activePlan ? nutritionApi.getPlanMeals(activePlan.id) : Promise.resolve([])),
    enabled: !!activePlan,
  });

  // 3. Fetch Food Intake Meals
  const { data: intakeMeals = [] } = useQuery({
    queryKey: ['intakeMeals', userId],
    queryFn: () => nutritionApi.getIntakeMeals(userId),
    enabled: !!userId,
  });

  // 4. Fetch Assessments
  const { data: assessments = [] } = useQuery({
    queryKey: ['inbodyAssessments', userId],
    queryFn: () => nutritionApi.getAssessments(userId),
    enabled: !!userId && segment === 'inbody',
  });

  // 5. Fetch Calculations
  const { data: calculations = [] } = useQuery({
    queryKey: ['nutritionCalculations', userId],
    queryFn: () => nutritionApi.getCalculations(userId),
    enabled: !!userId && segment === 'inbody',
  });

  // Mutations
  const createMealMutation = useMutation({
    mutationFn: () =>
      nutritionApi.createIntakeMeal(userId, {
        plannedMealId: selectedPlannedMealId || undefined,
        mealNameSnapshot: mealName.trim(),
        consumedAtUtc: new Date().toISOString(),
        notes: mealNotes.trim() || undefined,
      }),
    onSuccess: () => {
      setShowAddMealModal(false);
      setSelectedPlannedMealId(null);
      setMealName('');
      setMealNotes('');
      queryClient.invalidateQueries({ queryKey: ['intakeMeals', userId] });
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not create meal');
    },
  });

  const deleteMealMutation = useMutation({
    mutationFn: (intakeId: number) => nutritionApi.deleteIntakeMeal(userId, intakeId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intakeMeals', userId] });
    },
  });

  const createFoodMutation = useMutation({
    mutationFn: (intakeId: number) =>
      nutritionApi.createIntakeFood(intakeId, {
        foodNameSnapshot: foodName.trim(),
        quantity: parseFloat(quantity) || 1,
        unit: unit.trim() || 'g',
        calories: calories ? parseFloat(calories) : undefined,
        proteinGrams: parseFloat(protein) || 0,
        carbohydrateGrams: parseFloat(carbs) || 0,
        fatGrams: parseFloat(fat) || 0,
      }),
    onSuccess: () => {
      setActiveMealIdForFood(null);
      setFoodName('');
      setCalories('');
      setProtein('');
      setCarbs('');
      setFat('');
      queryClient.invalidateQueries({ queryKey: ['intakeMeals', userId] });
    },
    onError: (err: Error) => {
      Alert.alert('Error', err.message || 'Could not add food item');
    },
  });

  const deleteFoodMutation = useMutation({
    mutationFn: (logId: number) => nutritionApi.deleteIntakeFood(logId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['intakeMeals', userId] });
    },
  });

  // Intake stats
  const totalCaloriesLogged = intakeMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.calories || 0), 0) || 0),
    0
  );
  const totalProteinLogged = intakeMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.proteinGrams || 0), 0) || 0),
    0
  );
  const totalCarbsLogged = intakeMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.carbohydrateGrams || 0), 0) || 0),
    0
  );
  const totalFatLogged = intakeMeals.reduce(
    (acc, m) => acc + (m.foods?.reduce((fAcc, f) => fAcc + (f.fatGrams || 0), 0) || 0),
    0
  );

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
      bounces={true}
      alwaysBounceVertical={true}
    >
      {/* 3-way Segment Header */}
      <View style={[styles.segmentContainer, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
        <TouchableOpacity
          onPress={() => setSegment('intake')}
          style={[
            styles.segmentBtn,
            segment === 'intake' && { backgroundColor: theme.colors.champagne },
          ]}
        >
          <Text
            variant="caption"
            weight="bold"
            color={segment === 'intake' ? '#090B10' : theme.colors.textMuted}
          >
            {t('nutrition.tabIntake')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSegment('plan')}
          style={[
            styles.segmentBtn,
            segment === 'plan' && { backgroundColor: theme.colors.champagne },
          ]}
        >
          <Text
            variant="caption"
            weight="bold"
            color={segment === 'plan' ? '#090B10' : theme.colors.textMuted}
          >
            {t('nutrition.tabPlans')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => setSegment('inbody')}
          style={[
            styles.segmentBtn,
            segment === 'inbody' && { backgroundColor: theme.colors.champagne },
          ]}
        >
          <Text
            variant="caption"
            weight="bold"
            color={segment === 'inbody' ? '#090B10' : theme.colors.textMuted}
          >
            {t('nutrition.tabAssessments')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* SEGMENT 1: FOOD INTAKE TRACKER */}
      {segment === 'intake' && (
        <View style={styles.section}>
          {/* Daily Nutrition Target vs Actual Card */}
          <Card elevated highlighted style={styles.macroSummaryCard}>
            <View style={[styles.summaryHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View>
                <Text variant="caption" color={theme.colors.champagne} weight="semibold">
                  Today's Consumed Nutrition
                </Text>
                <Text variant="h2" weight="bold">
                  {Math.round(totalCaloriesLogged)} {t('nutrition.kcal')}
                </Text>
              </View>
              {activePlan && (
                <Badge
                  label={`Goal: ${Math.round(activePlan.targetCalories)} kcal`}
                  variant="default"
                  size="sm"
                />
              )}
            </View>

            <View style={[styles.macroBoxesRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('nutrition.protein')}
                </Text>
                <Text variant="body" weight="bold">
                  {Math.round(totalProteinLogged)}g
                </Text>
              </View>

              <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('nutrition.carbs')}
                </Text>
                <Text variant="body" weight="bold">
                  {Math.round(totalCarbsLogged)}g
                </Text>
              </View>

              <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                <Text variant="caption" color={theme.colors.textMuted}>
                  {t('nutrition.fat')}
                </Text>
                <Text variant="body" weight="bold">
                  {Math.round(totalFatLogged)}g
                </Text>
              </View>
            </View>

            <Button
              label={t('nutrition.logMealButton')}
              variant="primary"
              size="md"
              onPress={() => setShowAddMealModal(true)}
              style={{ marginTop: 12 }}
            />
          </Card>

          {/* Intake Meals List */}
          <Text variant="h3" weight="bold" style={styles.sectionTitle}>
            {t('nutrition.intakeHistory')} ({intakeMeals.length})
          </Text>

          {intakeMeals.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                {t('nutrition.noIntakeToday')}
              </Text>
            </Card>
          ) : (
            intakeMeals.map((meal) => {
              const mealCalories = meal.foods?.reduce((sum, f) => sum + (f.calories || 0), 0) || 0;
              const mealProtein = meal.foods?.reduce((sum, f) => sum + (f.proteinGrams || 0), 0) || 0;
              const mealCarbs = meal.foods?.reduce((sum, f) => sum + (f.carbohydrateGrams || 0), 0) || 0;
              const mealFat = meal.foods?.reduce((sum, f) => sum + (f.fatGrams || 0), 0) || 0;

              return (
                <Card key={meal.id} elevated style={styles.mealCard}>
                  <View style={[styles.mealHeaderRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" weight="bold">
                        {meal.mealNameSnapshot}
                      </Text>
                      <Text variant="caption" color={theme.colors.textMuted}>
                        {meal.consumedAtUtc
                          ? new Date(meal.consumedAtUtc).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''} • {Math.round(mealCalories)} kcal • P:{Math.round(mealProtein)}g C:{Math.round(mealCarbs)}g F:{Math.round(mealFat)}g
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => deleteMealMutation.mutate(meal.id)}
                      style={styles.iconActionBtn}
                    >
                      <Trash2 color={theme.colors.semantic.error} size={18} />
                    </TouchableOpacity>
                  </View>

                  {/* Foods within meal */}
                  <View style={styles.foodsList}>
                    {meal.foods?.map((food) => (
                      <View
                        key={food.id}
                        style={[
                          styles.foodItemRow,
                          {
                            flexDirection: isRTL ? 'row-reverse' : 'row',
                            backgroundColor: theme.colors.surfaceElevated,
                          },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text variant="caption" weight="bold">
                            {food.foodNameSnapshot}
                          </Text>
                          <Text variant="caption" color={theme.colors.textMuted}>
                            {food.quantity} {food.unit} • {Math.round(food.calories || 0)} kcal (P:{Math.round(food.proteinGrams)}g C:{Math.round(food.carbohydrateGrams)}g F:{Math.round(food.fatGrams)}g)
                          </Text>
                        </View>

                        <TouchableOpacity
                          onPress={() => deleteFoodMutation.mutate(food.id)}
                          style={styles.deleteFoodBtn}
                        >
                          <Trash2 color={theme.colors.textMuted} size={14} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>

                  {/* Add Food to this meal button */}
                  <Button
                    label={t('nutrition.addFoodButton')}
                    size="sm"
                    variant="outline"
                    onPress={() => setActiveMealIdForFood(meal.id)}
                    style={{ marginTop: 8 }}
                  />
                </Card>
              );
            })
          )}
        </View>
      )}

      {/* SEGMENT 2: PRESCRIBED PLAN (READ-ONLY) */}
      {segment === 'plan' && (
        <View style={styles.section}>
          {activePlan ? (
            <>
              <Card elevated highlighted style={styles.planOverviewCard}>
                <Badge label={activePlan.status} variant="champagne" size="sm" />
                <Text variant="h2" weight="bold" style={{ marginTop: 6 }}>
                  Plan #{activePlan.id}
                </Text>
                <Text variant="caption" color={theme.colors.textMuted}>
                  Prescribed Plan • {activePlan.targetCalories} kcal Target
                </Text>

                <View style={[styles.macroBoxesRow, { flexDirection: isRTL ? 'row-reverse' : 'row', marginTop: 12 }]}>
                  <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('nutrition.protein')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {Math.round(activePlan.proteinGrams)}g
                    </Text>
                  </View>

                  <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('nutrition.carbs')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {Math.round(activePlan.carbohydrateGrams)}g
                    </Text>
                  </View>

                  <View style={[styles.macroMiniBox, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('nutrition.fat')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {Math.round(activePlan.fatGrams)}g
                    </Text>
                  </View>
                </View>
              </Card>

              {/* Prescribed Meals */}
              <Text variant="h3" weight="bold" style={styles.sectionTitle}>
                Prescribed Meals ({planMeals.length})
              </Text>

              {planMeals.map((meal) => (
                <Card key={meal.id} elevated style={styles.planMealCard}>
                  <Text variant="body" weight="bold">
                    {meal.name}
                  </Text>
                  {meal.timeLabel ? (
                    <Text variant="caption" color={theme.colors.champagne}>
                      Timing: {meal.timeLabel}
                    </Text>
                  ) : null}

                  {meal.foods && meal.foods.length > 0 && (
                    <View style={styles.prescribedFoodsList}>
                      {meal.foods.map((food) => (
                        <View
                          key={food.id}
                          style={[
                            styles.prescribedFoodItem,
                            {
                              flexDirection: isRTL ? 'row-reverse' : 'row',
                              backgroundColor: theme.colors.surfaceElevated,
                            },
                          ]}
                        >
                          <Text variant="caption" weight="medium">
                            {food.foodName}
                          </Text>
                          <Text variant="caption" color={theme.colors.textMuted}>
                            {food.quantity} {food.unit} • {food.calories} kcal
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </Card>
              ))}
            </>
          ) : (
            <Card style={styles.emptyCard}>
              <Utensils color={theme.colors.champagne} size={40} style={{ alignSelf: 'center', marginBottom: 12 }} />
              <Text variant="h3" weight="bold" align="center">
                {t('nutrition.noPlan')}
              </Text>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center" style={{ marginTop: 6 }}>
                {t('nutrition.noPlanDesc')}
              </Text>
            </Card>
          )}
        </View>
      )}

      {/* SEGMENT 3: INBODY ASSESSMENTS & CALCULATIONS (READ-ONLY) */}
      {segment === 'inbody' && (
        <View style={styles.section}>
          {/* InBody Assessments */}
          <Text variant="h3" weight="bold" style={styles.sectionTitle}>
            {t('progress.inbodyTitle')} ({assessments.length})
          </Text>

          {assessments.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                {t('progress.noAssessments')}
              </Text>
              <Text variant="caption" color={theme.colors.textMuted} align="center" style={{ marginTop: 4 }}>
                {t('progress.noAssessmentsDesc')}
              </Text>
            </Card>
          ) : (
            assessments.map((a) => (
              <Card key={a.id} elevated style={styles.assessmentCard}>
                <View style={[styles.assessmentHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Scale color={theme.colors.champagne} size={20} />
                  <Text variant="body" weight="bold" style={{ flex: 1, marginHorizontal: 8 }}>
                    InBody Scan • {new Date(a.measuredAtUtc).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.inbodyMetricsGrid}>
                  <View style={[styles.inbodyPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('progress.weight')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {a.weightKg} kg
                    </Text>
                  </View>

                  <View style={[styles.inbodyPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('progress.bodyFatPercent')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {a.bodyFatPercentage ?? '--'}%
                    </Text>
                  </View>

                  <View style={[styles.inbodyPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('progress.skeletalMuscleMass')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {a.skeletalMuscleMassKg ?? '--'} kg
                    </Text>
                  </View>

                  <View style={[styles.inbodyPill, { backgroundColor: theme.colors.surfaceElevated }]}>
                    <Text variant="caption" color={theme.colors.textMuted}>
                      {t('progress.bmr')}
                    </Text>
                    <Text variant="body" weight="bold">
                      {a.deviceReportedBmrKcal ?? '--'} kcal
                    </Text>
                  </View>
                </View>
              </Card>
            ))
          )}

          {/* Historical Calculations */}
          <Text variant="h3" weight="bold" style={[styles.sectionTitle, { marginTop: 20 }]}>
            {t('progress.calculationsTitle')} ({calculations.length})
          </Text>

          {calculations.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Text variant="bodySm" color={theme.colors.textMuted} align="center">
                {t('progress.noCalculations')}
              </Text>
            </Card>
          ) : (
            calculations.map((c) => (
              <Card key={c.id} elevated style={styles.calculationCard}>
                <View style={[styles.assessmentHeader, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
                  <Text variant="body" weight="bold" style={{ flex: 1 }}>
                    Calculation #{c.id}
                  </Text>
                  <Badge
                    label={c.isConfirmed ? 'Confirmed' : 'Draft'}
                    variant={c.isConfirmed ? 'success' : 'default'}
                    size="sm"
                  />
                </View>

                <Text variant="caption" color={theme.colors.textMuted}>
                  Target: {Math.round(c.targetCalories)} kcal • Protein: {Math.round(c.proteinGrams)}g • Carbs: {Math.round(c.carbohydrateGrams)}g • Fat: {Math.round(c.fatGrams)}g
                </Text>
              </Card>
            ))
          )}
        </View>
      )}

      {/* MODAL 1: ADD MEAL */}
      <Modal visible={showAddMealModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={styles.modalCard}>
            <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
              {t('nutrition.logMealButton')}
            </Text>

            {/* Prescribed Meals Quick-Select */}
            {planMeals.length > 0 && (
              <View style={{ marginBottom: 12 }}>
                <Text variant="caption" color={theme.colors.champagne} weight="semibold" style={{ marginBottom: 6 }}>
                  Link to Prescribed Meal:
                </Text>
                <ScrollView horizontal nestedScrollEnabled={true} showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                  {planMeals.map((pm) => {
                    const isSelected = selectedPlannedMealId === pm.id;
                    return (
                      <TouchableOpacity
                        key={pm.id}
                        onPress={() => {
                          if (isSelected) {
                            setSelectedPlannedMealId(null);
                          } else {
                            setSelectedPlannedMealId(pm.id);
                            setMealName(pm.name);
                          }
                        }}
                        style={{
                          paddingHorizontal: 10,
                          paddingVertical: 5,
                          borderRadius: 6,
                          borderWidth: 1,
                          backgroundColor: isSelected ? theme.colors.champagne : theme.colors.surfaceElevated,
                          borderColor: isSelected ? theme.colors.champagne : theme.colors.borderSubtle,
                        }}
                      >
                        <Text
                          variant="caption"
                          weight={isSelected ? 'bold' : 'regular'}
                          color={isSelected ? '#090B10' : theme.colors.textPrimary}
                        >
                          {pm.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <TextInput
              placeholder={t('nutrition.mealNamePlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              value={mealName}
              onChangeText={setMealName}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <TextInput
              placeholder="Notes (optional)"
              placeholderTextColor={theme.colors.textMuted}
              value={mealNotes}
              onChangeText={setMealNotes}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.modalActionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Button
                label={t('common.cancel')}
                variant="ghost"
                size="md"
                onPress={() => setShowAddMealModal(false)}
              />
              <Button
                label={createMealMutation.isPending ? t('common.loading') : t('common.save')}
                variant="primary"
                size="md"
                loading={createMealMutation.isPending}
                disabled={!mealName.trim()}
                onPress={() => createMealMutation.mutate()}
              />
            </View>
          </Card>
        </View>
      </Modal>

      {/* MODAL 2: ADD FOOD TO MEAL */}
      <Modal visible={activeMealIdForFood !== null} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <Card elevated highlighted style={styles.modalCard}>
            <Text variant="h3" weight="bold" style={{ marginBottom: 12 }}>
              {t('nutrition.addFoodButton')}
            </Text>

            <TextInput
              placeholder={t('nutrition.foodNamePlaceholder')}
              placeholderTextColor={theme.colors.textMuted}
              value={foodName}
              onChangeText={setFoodName}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.twoColRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <TextInput
                placeholder="Quantity"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
                value={quantity}
                onChangeText={setQuantity}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.background,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
              <TextInput
                placeholder="Unit (g, oz, svg)"
                placeholderTextColor={theme.colors.textMuted}
                value={unit}
                onChangeText={setUnit}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.background,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
            </View>

            <TextInput
              placeholder="Calories (kcal)"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="numeric"
              value={calories}
              onChangeText={setCalories}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.background,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            />

            <View style={[styles.macroInputsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <TextInput
                placeholder="Protein (g)"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
                value={protein}
                onChangeText={setProtein}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.background,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
              <TextInput
                placeholder="Carbs (g)"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
                value={carbs}
                onChangeText={setCarbs}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.background,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
              <TextInput
                placeholder="Fat (g)"
                placeholderTextColor={theme.colors.textMuted}
                keyboardType="numeric"
                value={fat}
                onChangeText={setFat}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: theme.colors.background,
                    color: theme.colors.textPrimary,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
            </View>

            <View style={[styles.modalActionsRow, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
              <Button
                label={t('common.cancel')}
                variant="ghost"
                size="md"
                onPress={() => setActiveMealIdForFood(null)}
              />
              <Button
                label={createFoodMutation.isPending ? t('common.loading') : t('common.save')}
                variant="primary"
                size="md"
                loading={createFoodMutation.isPending}
                disabled={!foodName.trim()}
                onPress={() => {
                  if (activeMealIdForFood) {
                    createFoodMutation.mutate(activeMealIdForFood);
                  }
                }}
              />
            </View>
          </Card>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  segmentContainer: {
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
  section: {
    gap: 12,
  },
  sectionTitle: {
    marginTop: 8,
    marginBottom: 6,
  },
  macroSummaryCard: {
    marginBottom: 8,
  },
  summaryHeader: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  macroBoxesRow: {
    gap: 8,
  },
  macroMiniBox: {
    flex: 1,
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  mealCard: {
    marginBottom: 10,
  },
  mealHeaderRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  iconActionBtn: {
    padding: 6,
  },
  foodsList: {
    gap: 6,
    marginVertical: 4,
  },
  foodItemRow: {
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deleteFoodBtn: {
    padding: 4,
  },
  planOverviewCard: {
    marginBottom: 12,
  },
  planMealCard: {
    marginBottom: 10,
  },
  prescribedFoodsList: {
    marginTop: 8,
    gap: 6,
  },
  prescribedFoodItem: {
    padding: 8,
    borderRadius: 6,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyCard: {
    paddingVertical: 32,
    marginTop: 10,
  },
  assessmentCard: {
    marginBottom: 10,
  },
  assessmentHeader: {
    alignItems: 'center',
    marginBottom: 10,
  },
  inbodyMetricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inbodyPill: {
    width: '48%',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  calculationCard: {
    marginBottom: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9, 11, 16, 0.85)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    padding: 18,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  twoColRow: {
    gap: 10,
  },
  macroInputsRow: {
    gap: 8,
  },
  modalActionsRow: {
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
});
