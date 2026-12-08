import { coachApi } from '../src/api/coachApi';
import { apiClient } from '../src/api/client';

jest.mock('../src/api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('Complete Coach Experience Workflows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Coach Roster & Request Management', () => {
    it('retrieves assigned trainees and handles accept/reject workflows', async () => {
      const coachId = 10;

      // 1. Get trainees
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 1,
            coachId,
            traineeId: 101,
            traineeName: 'John Doe',
            status: 0,
            startedAtUtc: '2026-11-01T00:00:00Z',
          },
        ],
      });
      const trainees = await coachApi.getCoachTrainees(coachId);
      expect(trainees).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith(`/api/coaches/${coachId}/trainees`);

      // 2. Accept request
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          requestId: 5,
          relationshipId: 2,
          coachId,
          traineeId: 102,
          status: 'Accepted',
        },
      });
      const acceptRes = await coachApi.acceptRequest(coachId, 5);
      expect(acceptRes.status).toBe('Accepted');
      expect(apiClient.post).toHaveBeenCalledWith(`/api/coaches/${coachId}/requests/5/accept`);

      // 3. Reject request with reason
      (apiClient.post as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.rejectRequest(coachId, 6, 'Roster is full');
      expect(apiClient.post).toHaveBeenCalledWith(`/api/coaches/${coachId}/requests/6/reject`, {
        rejectionReason: 'Roster is full',
      });
    });
  });

  describe('Nutrition Authoring & Target Calculations', () => {
    it('records InBody, runs nutrition calculation, confirms, and creates nutrition plan', async () => {
      const traineeId = 101;

      // 1. Record InBody
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 50,
          traineeId,
          weightKg: 80.5,
          bodyFatPercentage: 16.0,
          measuredAtUtc: '2026-11-10T10:00:00Z',
        },
      });
      const inBody = await coachApi.recordInBodyAssessment(traineeId, {
        weightKg: 80.5,
        bodyFatPercentage: 16.0,
        measuredAtUtc: '2026-11-10T10:00:00Z',
      });
      expect(inBody.weightKg).toBe(80.5);
      expect(apiClient.post).toHaveBeenCalledWith(
        `/api/nutrition/trainees/${traineeId}/assessments`,
        expect.objectContaining({ weightKg: 80.5 })
      );

      // 2. Run calculation
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 99,
          traineeId,
          targetCalories: 2500,
          isConfirmed: false,
        },
      });
      const calc = await coachApi.calculateNutrition(traineeId, {
        inBodyAssessmentId: 50,
        activityFactor: 1.55,
        goalAdjustmentPercent: -10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
      });
      expect(calc.targetCalories).toBe(2500);
      expect(apiClient.post).toHaveBeenCalledWith(
        `/api/nutrition/trainees/${traineeId}/calculations`,
        expect.objectContaining({ activityFactor: 1.55 })
      );

      // 3. Confirm calculation
      (apiClient.post as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.confirmCalculation(99);
      expect(apiClient.post).toHaveBeenCalledWith('/api/nutrition/calculations/99/confirm');

      // 4. Create nutrition plan
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 301,
          traineeId,
          targetCalories: 2500,
          isCurrentlyValid: true,
        },
      });
      const plan = await coachApi.createNutritionPlan(traineeId, {
        startDate: '2026-11-10',
        targetCalories: 2500,
      });
      expect(plan.id).toBe(301);
      expect(apiClient.post).toHaveBeenCalledWith(
        `/api/nutrition/trainees/${traineeId}/plans`,
        expect.objectContaining({ targetCalories: 2500 })
      );
    });
  });

  describe('Coaching Plan & Workout Authoring', () => {
    it('creates coaching plan, adds days, and prescribes exercises', async () => {
      // 1. Create plan
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 12,
          name: 'Hypertrophy Phase 1',
          traineeId: 101,
          status: 0,
        },
      });
      const plan = await coachApi.createCoachingPlan({
        name: 'Hypertrophy Phase 1',
        traineeId: 101,
        startDate: '2026-11-10',
        endDate: '2027-02-02',
      });
      expect(plan.id).toBe(12);
      expect(apiClient.post).toHaveBeenCalledWith('/api/Plans', expect.objectContaining({ name: 'Hypertrophy Phase 1' }));

      // 2. Add day
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 41,
          coachingPlanId: 12,
          name: 'Push Day',
          order: 1,
          sessionsPerWeek: 1,
        },
      });
      const day = await coachApi.createPlanDay(12, {
        name: 'Push Day',
        order: 1,
        sessionsPerWeek: 1,
      });
      expect(day.id).toBe(41);
      expect(apiClient.post).toHaveBeenCalledWith('/api/plans/12/days', expect.objectContaining({ name: 'Push Day' }));

      // 3. Add exercise to day
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 88,
          planDayId: 41,
          exerciseId: 1,
          order: 1,
          sets: [{ id: 1, setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 }],
        },
      });
      const exercise = await coachApi.addExerciseToDay(12, 41, {
        exerciseId: 1,
        order: 1,
        sets: [{ setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 }],
      });
      expect(exercise.id).toBe(88);
      expect(apiClient.post).toHaveBeenCalledWith('/api/plans/12/days/41/exercises', expect.any(Object));

      // 4. Activate plan
      (apiClient.post as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.activatePlan(12);
      expect(apiClient.post).toHaveBeenCalledWith('/api/Plans/12/activate');
    });
  });

  describe('Coach Profile Management', () => {
    it('retrieves and updates professional qualifications and specialties', async () => {
      const coachId = 10;
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          coachId,
          professionalTitle: 'Strength Coach',
          bio: 'Elite trainer',
        },
      });
      const profile = await coachApi.getCoachProfile(coachId);
      expect(profile.professionalTitle).toBe('Strength Coach');

      (apiClient.put as jest.Mock).mockResolvedValueOnce({
        data: {
          coachId,
          professionalTitle: 'Senior Strength Coach',
          bio: 'Elite trainer updated',
        },
      });
      const updated = await coachApi.updateCoachProfile(coachId, {
        professionalTitle: 'Senior Strength Coach',
      });
      expect(updated.professionalTitle).toBe('Senior Strength Coach');
      expect(apiClient.put).toHaveBeenCalledWith(
        `/api/nutrition/coaches/${coachId}/profile`,
        { professionalTitle: 'Senior Strength Coach' }
      );
    });
  });

  describe('Progressive Overload & Full Lifecycle Management', () => {
    it('fetches plan adherence progress and overload recommendations', async () => {
      const planId = 12;

      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          coachingPlanId: planId,
          planName: 'Hypertrophy Phase 1',
          totalDays: 3,
          expectedSessions: 12,
          completedSessionsCount: 10,
          sessionsCreditedTowardAdherence: 10,
          extraSessionsCount: 0,
          adherencePercentage: 83.33,
        },
      });

      const progress = await coachApi.getPlanProgress(planId);
      expect(progress.adherencePercentage).toBeCloseTo(83.33);
      expect(apiClient.get).toHaveBeenCalledWith(`/api/Progress/plans/${planId}`);

      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          coachingPlanId: planId,
          planName: 'Hypertrophy Phase 1',
          isAvailable: true,
          message: 'Overload analysis active',
          requiredConsecutiveSuccessfulSessions: 2,
          recommendations: [
            {
              planExerciseSetId: 10,
              planExerciseId: 1,
              exerciseName: 'Bench Press',
              setNumber: 1,
              targetMinReps: 8,
              targetMaxReps: 12,
              targetWeightKg: 80,
              consecutiveSuccessfulSessions: 2,
              recommendationStatus: 'Increase Weight',
              message: 'Consistently achieved upper rep target. Increase weight by 2.5 kg.',
            },
          ],
        },
      });

      const recs = await coachApi.getPlanOverloadRecommendations(planId);
      expect(recs.isAvailable).toBe(true);
      expect(recs.recommendations[0].recommendationStatus).toBe('Increase Weight');
      expect(apiClient.get).toHaveBeenCalledWith(`/api/Progress/plans/${planId}/overload-recommendations`);
    });

    it('cancels plans, deletes plan days, and removes exercises', async () => {
      const planId = 12;
      const dayId = 41;
      const exId = 88;

      (apiClient.post as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.cancelPlan(planId);
      expect(apiClient.post).toHaveBeenCalledWith(`/api/Plans/${planId}/cancel`);

      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.deletePlanDay(planId, dayId);
      expect(apiClient.delete).toHaveBeenCalledWith(`/api/plans/${planId}/days/${dayId}`);

      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ data: {} });
      await coachApi.deletePlanExercise(planId, dayId, exId);
      expect(apiClient.delete).toHaveBeenCalledWith(`/api/plans/${planId}/days/${dayId}/exercises/${exId}`);
    });

    it('inspects athlete food intake and manages prescribed meals and foods', async () => {
      const traineeId = 101;
      const planId = 301;
      const mealId = 55;

      // 1. Inspect athlete food intake
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 1,
            traineeId,
            mealNameSnapshot: 'Breakfast',
            consumedAtUtc: '2026-11-10T08:00:00Z',
            foods: [
              {
                id: 10,
                foodNameSnapshot: 'Oats',
                quantity: 100,
                unit: 'g',
                calories: 380,
                proteinGrams: 12,
                carbohydrateGrams: 68,
                fatGrams: 7,
              },
            ],
          },
        ],
      });
      const intake = await coachApi.getTraineeFoodIntake(traineeId);
      expect(intake).toHaveLength(1);
      expect(intake[0].mealNameSnapshot).toBe('Breakfast');
      expect(apiClient.get).toHaveBeenCalledWith(`/api/nutrition/trainees/${traineeId}/intake-meals`);

      // 2. Add prescribed meal
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: { id: mealId, nutritionPlanId: planId, name: 'Post-Workout Shake', sortOrder: 1 },
      });
      const meal = await coachApi.createPrescribedMeal(planId, {
        name: 'Post-Workout Shake',
        sortOrder: 1,
      });
      expect(meal.id).toBe(mealId);
      expect(apiClient.post).toHaveBeenCalledWith(`/api/nutrition/plans/${planId}/meals`, {
        name: 'Post-Workout Shake',
        sortOrder: 1,
      });

      // 3. Add food to prescribed meal
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: { id: 70, foodName: 'Whey Isolate', quantity: 1, unit: 'scoop', calories: 120 },
      });
      const food = await coachApi.addFoodToMeal(mealId, {
        foodName: 'Whey Isolate',
        quantity: 1,
        unit: 'scoop',
        calories: 120,
        proteinGrams: 25,
        carbohydrateGrams: 2,
        fatGrams: 1,
      });
      expect(food.id).toBe(70);
      expect(apiClient.post).toHaveBeenCalledWith(`/api/nutrition/meals/${mealId}/foods`, expect.objectContaining({ foodName: 'Whey Isolate' }));

      // 4. Change nutrition plan status (activate / cancel)
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: { id: planId, status: 'Active' },
      });
      const activatedPlan = await coachApi.changeNutritionPlanStatus(planId, 'activate');
      expect(activatedPlan.status).toBe('Active');
      expect(apiClient.post).toHaveBeenCalledWith(`/api/nutrition/plans/${planId}/activate`);
    });
  });
});
