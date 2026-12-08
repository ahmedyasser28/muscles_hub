using Muscles_Hub.DTOs.Nutrition;

namespace Muscles_Hub.Services.Interfaces;

public interface INutritionService
{
    Task<TraineeProfileResponseDto> GetTraineeProfileAsync(int traineeId, int actorId, string role);
    Task<TraineeProfileResponseDto> CreateTraineeProfileAsync(int actorId, string role, UpdateTraineeProfileDto dto);
    Task<TraineeProfileResponseDto> SaveTraineeProfileAsync(int traineeId, int actorId, string role, UpdateTraineeProfileDto dto);
    Task<CoachProfileResponseDto> GetCoachProfileAsync(int coachId, int actorId, string role);
    Task<CoachProfileResponseDto> CreateCoachProfileAsync(int actorId, string role, UpdateCoachProfileDto dto);
    Task<CoachProfileResponseDto> SaveCoachProfileAsync(int coachId, int actorId, string role, UpdateCoachProfileDto dto);
    Task<object> GetMyProfileAsync(int actorId, string role);
    Task<IReadOnlyList<InBodyAssessmentResponseDto>> GetAssessmentsAsync(int traineeId, int actorId, string role);
    Task<InBodyAssessmentResponseDto> SaveAssessmentAsync(int traineeId, int? assessmentId, int actorId, string role, InBodyAssessmentRequestDto dto);
    Task<CalculationResultDto> CalculateAsync(int traineeId, int actorId, string role, CalculateNutritionDto dto);
    Task<IReadOnlyList<CalculationResultDto>> GetCalculationsAsync(int traineeId, int actorId, string role);
    Task<CalculationResultDto> ConfirmCalculationAsync(int calculationId, int actorId, string role);
    Task<IReadOnlyList<NutritionPlanResponseDto>> GetPlansAsync(int traineeId, int actorId, string role);
    Task<NutritionPlanResponseDto> GetPlanAsync(int planId, int actorId, string role);
    Task<NutritionPlanResponseDto> CreatePlanAsync(int traineeId, int actorId, string role, CreateNutritionPlanDto dto);
    Task<NutritionPlanResponseDto> UpdatePlanAsync(int planId, int actorId, string role, UpdateNutritionPlanDto dto);
    Task<NutritionPlanResponseDto> SetPlanStatusAsync(int planId, int actorId, string role, string action);
    Task<IReadOnlyList<MealResponseDto>> GetMealsAsync(int planId, int actorId, string role);
    Task<MealResponseDto> SaveMealAsync(int planId, int? mealId, int actorId, string role, CreateMealDto dto);
    Task<MealFoodResponseDto> SaveMealFoodAsync(int mealId, int? foodId, int actorId, string role, MealFoodDto dto);
    Task DeleteMealAsync(int planId, int mealId, int actorId, string role);
    Task DeleteMealFoodAsync(int mealId, int foodId, int actorId, string role);
    Task<IReadOnlyList<FoodIntakeMealResponseDto>> GetIntakeAsync(int traineeId, int actorId, string role);
    Task<FoodIntakeMealResponseDto> SaveIntakeMealAsync(int traineeId, int? intakeId, int actorId, string role, FoodIntakeMealDto dto);
    Task<FoodIntakeLogResponseDto> SaveIntakeLogAsync(int intakeId, int? logId, int actorId, string role, FoodIntakeLogDto dto);
    Task DeleteIntakeLogAsync(int logId, int actorId, string role);
    Task DeleteIntakeMealAsync(int intakeId, int actorId, string role);
}
