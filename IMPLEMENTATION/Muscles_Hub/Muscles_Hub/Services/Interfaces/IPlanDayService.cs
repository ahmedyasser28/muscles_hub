using Muscles_Hub.DTOs.PlanDays;
using Muscles_Hub.DTOs.PlanExercises;

namespace Muscles_Hub.Services.Interfaces;

public interface IPlanDayService
{
    Task<IEnumerable<PlanDayResponseDto>> GetPlanDaysAsync(int planId, int userId, string role);
    Task<PlanDayResponseDto?> GetPlanDayByIdAsync(int planId, int dayId, int userId, string role);
    Task<PlanDayResponseDto> CreatePlanDayAsync(int planId, CreatePlanDayDto dto, int coachId);
    Task<PlanDayResponseDto?> UpdatePlanDayAsync(int planId, int dayId, UpdatePlanDayDto dto, int coachId);
    Task<bool> DeletePlanDayAsync(int planId, int dayId, int coachId);
    
    Task<PlanExerciseResponseDto> AddExerciseToDayAsync(int planId, int dayId, AddPlanExerciseDto dto, int coachId);
    Task<PlanExerciseResponseDto?> UpdatePlanExerciseAsync(int planId, int dayId, int planExerciseId, UpdatePlanExerciseDto dto, int coachId);
    Task<bool> RemovePlanExerciseAsync(int planId, int dayId, int planExerciseId, int coachId);
}
