using Muscles_Hub.Models;

namespace Muscles_Hub.Services.Interfaces;

public interface IAdminUserService
{
    Task<IList<ApplicationUser>> GetTraineesAsync();
    Task<IList<ApplicationUser>> GetCoachesAsync();
    Task<ApplicationUser?> PromoteTraineeToCoachAsync(int userId);
    Task<AdminUserDeletionResult> DeleteAccountAsync(int userId);
}

public enum AdminUserDeletionResult
{
    Deleted,
    NotFound,
    ProtectedAdmin,
    UnsupportedRole,
    HasRelatedRecords
}
