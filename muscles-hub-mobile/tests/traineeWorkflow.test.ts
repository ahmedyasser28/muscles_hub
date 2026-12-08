import { workoutApi } from '../src/api/workoutApi';
import { nutritionApi } from '../src/api/nutritionApi';
import { coachApi } from '../src/api/coachApi';
import { complaintApi } from '../src/api/complaintApi';
import { apiClient } from '../src/api/client';

jest.mock('../src/api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('Complete Trainee Experience End-to-End Workflows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Workout & Session Tracking Flow', () => {
    it('fetches coaching plans, starts workout session, logs set performance, and completes session', async () => {
      // 1. Get plans
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [{ id: 10, name: 'Hypertrophy Block 1', daysCount: 4, status: 1 }],
      });
      const plans = await workoutApi.getPlans();
      expect(plans).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/Plans');

      // 2. Start session
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 501,
          coachingPlanId: 10,
          planDayId: 1,
          planDayName: 'Push Day A',
          traineeId: 42,
          startedAtUtc: '2026-11-08T10:00:00Z',
          status: 0,
          performances: [],
        },
      });
      const session = await workoutApi.startSession(10, 1);
      expect(session.id).toBe(501);
      expect(apiClient.post).toHaveBeenCalledWith('/api/plans/10/days/1/sessions', {});

      // 3. Record performance
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 901,
          workoutSessionId: 501,
          planExerciseSetId: 101,
          actualReps: 12,
          actualWeightKg: 80,
          recordedAtUtc: '2026-11-08T10:05:00Z',
        },
      });
      const perf = await workoutApi.recordPerformance(501, {
        planExerciseSetId: 101,
        actualReps: 12,
        actualWeightKg: 80,
      });
      expect(perf.actualReps).toBe(12);
      expect(perf.actualWeightKg).toBe(80);
      expect(apiClient.post).toHaveBeenCalledWith('/api/sessions/501/performances', {
        planExerciseSetId: 101,
        actualReps: 12,
        actualWeightKg: 80,
      });

      // 4. Complete session
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          ...session,
          status: 1,
          completedAtUtc: '2026-11-08T11:00:00Z',
        },
      });
      const completed = await workoutApi.completeSession(501, { notes: 'Great pump!' });
      expect(completed.status).toBe(1);
      expect(apiClient.post).toHaveBeenCalledWith('/api/sessions/501/complete', {
        notes: 'Great pump!',
      });
    });
  });

  describe('Nutrition Plans & Daily Food Intake Flow', () => {
    it('allows Trainee to manage daily food intake and log foods without requiring an active plan', async () => {
      const traineeId = 42;

      // 1. Create intake meal
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 201,
          traineeId,
          mealNameSnapshot: 'Breakfast Oatmeal',
          consumedAtUtc: '2026-11-08T08:30:00Z',
          foods: [],
        },
      });
      const meal = await nutritionApi.createIntakeMeal(traineeId, {
        mealNameSnapshot: 'Breakfast Oatmeal',
        consumedAtUtc: '2026-11-08T08:30:00Z',
      });
      expect(meal.id).toBe(201);
      expect(apiClient.post).toHaveBeenCalledWith(
        `/api/nutrition/trainees/${traineeId}/intake-meals`,
        {
          mealNameSnapshot: 'Breakfast Oatmeal',
          consumedAtUtc: '2026-11-08T08:30:00Z',
        }
      );

      // 2. Add food item to intake meal
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 701,
          foodIntakeMealId: 201,
          foodNameSnapshot: 'Rolled Oats',
          quantity: 100,
          unit: 'g',
          calories: 389,
          proteinGrams: 16.9,
          carbohydrateGrams: 66.3,
          fatGrams: 6.9,
        },
      });
      const food = await nutritionApi.createIntakeFood(201, {
        foodNameSnapshot: 'Rolled Oats',
        quantity: 100,
        unit: 'g',
        calories: 389,
        proteinGrams: 16.9,
        carbohydrateGrams: 66.3,
        fatGrams: 6.9,
      });
      expect(food.calories).toBe(389);
      expect(apiClient.post).toHaveBeenCalledWith('/api/nutrition/intake-meals/201/foods', {
        foodNameSnapshot: 'Rolled Oats',
        quantity: 100,
        unit: 'g',
        calories: 389,
        proteinGrams: 16.9,
        carbohydrateGrams: 66.3,
        fatGrams: 6.9,
      });

      // 3. Delete food item
      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ status: 204 });
      await nutritionApi.deleteIntakeFood(701);
      expect(apiClient.delete).toHaveBeenCalledWith('/api/nutrition/intake-foods/701');

      // 4. Delete intake meal
      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ status: 204 });
      await nutritionApi.deleteIntakeMeal(traineeId, 201);
      expect(apiClient.delete).toHaveBeenCalledWith(
        `/api/nutrition/trainees/${traineeId}/intake-meals/201`
      );
    });
  });

  describe('Coach Browsing, Assignment Request & Complaints Flow', () => {
    it('allows Trainee to browse coaches, submit request, and file a complaint', async () => {
      // 1. Browse coaches
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 5,
            fullName: 'Coach Sarah',
            email: 'sarah@muscleshub.com',
            specialty: 'Hypertrophy & Fat Loss',
            isAvailable: true,
            activeAthletesCount: 3,
            maxCapacity: 10,
          },
        ],
      });
      const coaches = await coachApi.getCoaches();
      expect(coaches).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/Coaches');

      // 2. Submit assignment request
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 88,
          traineeId: 42,
          coachId: 5,
          status: 0,
          notes: 'Looking for a dedicated prep coach.',
          createdAtUtc: '2026-11-08T12:00:00Z',
        },
      });
      const request = await coachApi.submitRequest({
        coachId: 5,
        notes: 'Looking for a dedicated prep coach.',
      });
      expect(request.id).toBe(88);
      expect(apiClient.post).toHaveBeenCalledWith('/api/requests', {
        coachId: 5,
        notes: 'Looking for a dedicated prep coach.',
      });

      // 3. Cancel request
      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ status: 200 });
      await coachApi.cancelRequest(88);
      expect(apiClient.delete).toHaveBeenCalledWith('/api/requests/88');

      // 4. Submit complaint against coach
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 301,
          traineeId: 42,
          coachId: 5,
          subject: 'Unresponsive communication',
          description: 'No response to workout check-ins for two weeks.',
          status: 'Submitted',
          createdAtUtc: '2026-11-08T13:00:00Z',
        },
      });
      const complaint = await complaintApi.submitComplaint({
        coachId: 5,
        subject: 'Unresponsive communication',
        description: 'No response to workout check-ins for two weeks.',
      });
      expect(complaint.status).toBe('Submitted');
      expect(apiClient.post).toHaveBeenCalledWith('/api/complaints', {
        coachId: 5,
        subject: 'Unresponsive communication',
        description: 'No response to workout check-ins for two weeks.',
      });

      // 5. Active coach and relationship history
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 1,
          coachId: 5,
          coachName: 'Coach Mike',
          coachEmail: 'mike@muscleshub.com',
          traineeId: 42,
          status: 0,
          startedAtUtc: '2026-11-01T00:00:00Z',
        },
      });
      const activeCoach = await coachApi.getActiveCoach(42);
      expect(activeCoach?.coachName).toBe('Coach Mike');
      expect(apiClient.get).toHaveBeenCalledWith('/api/trainees/42/active-coach');

      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 1,
            coachId: 5,
            coachName: 'Coach Mike',
            coachEmail: 'mike@muscleshub.com',
            traineeId: 42,
            status: 0,
            startedAtUtc: '2026-11-01T00:00:00Z',
          },
        ],
      });
      const history = await coachApi.getRelationshipHistory(42);
      expect(history).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/trainees/42/relationship-history');
    });

    it('links planned meals during food intake and allows performance updating', async () => {
      // 1. Food intake linked to plannedMealId
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 10,
          traineeId: 42,
          plannedMealId: 55,
          mealNameSnapshot: 'Breakfast (Pre-Workout)',
          consumedAtUtc: '2026-11-10T08:00:00Z',
        },
      });
      const intakeMeal = await nutritionApi.createIntakeMeal(42, {
        plannedMealId: 55,
        mealNameSnapshot: 'Breakfast (Pre-Workout)',
        consumedAtUtc: '2026-11-10T08:00:00Z',
      });
      expect(intakeMeal.plannedMealId).toBe(55);
      expect(apiClient.post).toHaveBeenCalledWith('/api/nutrition/trainees/42/intake-meals', {
        plannedMealId: 55,
        mealNameSnapshot: 'Breakfast (Pre-Workout)',
        consumedAtUtc: '2026-11-10T08:00:00Z',
      });

      // 2. Performance update
      (apiClient.put as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 99,
          workoutSessionId: 1,
          actualReps: 12,
          actualWeightKg: 85,
        },
      });
      const updatedPerf = await workoutApi.updatePerformance(1, 99, {
        actualReps: 12,
        actualWeightKg: 85,
      });
      expect(updatedPerf.actualReps).toBe(12);
      expect(apiClient.put).toHaveBeenCalledWith('/api/sessions/1/performances/99', {
        actualReps: 12,
        actualWeightKg: 85,
      });
    });
  });
});
