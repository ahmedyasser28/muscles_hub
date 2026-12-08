namespace Muscles_Hub.Services.Interfaces;

public interface ICoachAuthorizationService
{
    /// <summary>
    /// Evaluates the 3-tier authorization hierarchy:
    /// 1. Specific relationship in CoachTraineeRelationships (Active -> true, Terminated/Transferred -> false)
    /// 2. Trainee currently has an active relationship with another Coach -> false
    /// 3. Transitional fallback to legacy CoachingPlans
    /// </summary>
    Task<bool> IsCoachAuthorizedForTraineeAsync(int coachId, int traineeId);
}
