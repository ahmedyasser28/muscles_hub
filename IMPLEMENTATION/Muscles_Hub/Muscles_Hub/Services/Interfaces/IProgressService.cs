using Muscles_Hub.DTOs.Progress;

namespace Muscles_Hub.Services.Interfaces;

public interface IProgressService
{
    Task<ProgressSummaryDto> GetSummaryAsync(int traineeId);
    Task<PlanProgressDto?> GetPlanProgressAsync(int planId, int userId, string role);
    Task<PlanOverloadRecommendationsDto?> GetPlanOverloadRecommendationsAsync(int planId, int userId, string role);
}
