using Muscles_Hub.DTOs.Plans;

namespace Muscles_Hub.Services.Interfaces;

public interface ICoachingPlanService
{
    Task<IEnumerable<CoachingPlanResponseDto>> GetPlansAsync(int userId, string role);
    Task<CoachingPlanResponseDto?> GetPlanByIdAsync(int id, int userId, string role);
    Task<CoachingPlanResponseDto> CreatePlanAsync(CreateCoachingPlanDto dto, int coachId);
    Task<CoachingPlanResponseDto?> UpdatePlanAsync(int id, UpdateCoachingPlanDto dto, int coachId);
    Task<bool> ActivatePlanAsync(int id, int coachId);
    Task<bool> CancelPlanAsync(int id, int coachId);
}
