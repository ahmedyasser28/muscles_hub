using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.Models;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class AdminUserService : IAdminUserService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ApplicationDbContext _context;

    public AdminUserService(UserManager<ApplicationUser> userManager, ApplicationDbContext context)
    {
        _userManager = userManager;
        _context = context;
    }

    public Task<IList<ApplicationUser>> GetTraineesAsync() => _userManager.GetUsersInRoleAsync("Trainee");
    public Task<IList<ApplicationUser>> GetCoachesAsync() => _userManager.GetUsersInRoleAsync("Coach");

    public async Task<ApplicationUser?> PromoteTraineeToCoachAsync(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null) return null;

        if (await _userManager.IsInRoleAsync(user, "Admin"))
        {
            throw new InvalidOperationException("Admin accounts cannot be changed through this endpoint.");
        }

        if (!await _userManager.IsInRoleAsync(user, "Trainee"))
        {
            throw new InvalidOperationException("Only Trainee accounts can be changed to Coach.");
        }

        var addCoachResult = await _userManager.AddToRoleAsync(user, "Coach");
        if (!addCoachResult.Succeeded)
        {
            throw new InvalidOperationException(string.Join("; ", addCoachResult.Errors.Select(e => e.Description)));
        }

        var removeTraineeResult = await _userManager.RemoveFromRoleAsync(user, "Trainee");
        if (!removeTraineeResult.Succeeded)
        {
            await _userManager.RemoveFromRoleAsync(user, "Coach");
            throw new InvalidOperationException(string.Join("; ", removeTraineeResult.Errors.Select(e => e.Description)));
        }

        return user;
    }

    public async Task<AdminUserDeletionResult> DeleteAccountAsync(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null) return AdminUserDeletionResult.NotFound;

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Contains("Admin", StringComparer.Ordinal))
            return AdminUserDeletionResult.ProtectedAdmin;

        if (!roles.Contains("Coach", StringComparer.Ordinal) && !roles.Contains("Trainee", StringComparer.Ordinal))
            return AdminUserDeletionResult.UnsupportedRole;

        var hasRelatedRecords = await _context.CoachingPlans.AnyAsync(p => p.CoachId == userId || p.TraineeId == userId)
            || await _context.Exercises.AnyAsync(e => e.CreatedByCoachId == userId)
            || await _context.WorkoutSessions.AnyAsync(s => s.TraineeId == userId)
            || await _context.TraineeProfiles.AnyAsync(p => p.TraineeId == userId)
            || await _context.CoachProfiles.AnyAsync(p => p.CoachId == userId)
            || await _context.InBodyAssessments.AnyAsync(a => a.TraineeId == userId || a.RecordedByCoachId == userId)
            || await _context.NutritionCalculations.AnyAsync(c => c.TraineeId == userId || c.CoachId == userId || c.ConfirmedByCoachId == userId)
            || await _context.NutritionPlans.AnyAsync(p => p.TraineeId == userId || p.CoachId == userId)
            || await _context.FoodIntakeMeals.AnyAsync(m => m.TraineeId == userId);

        if (hasRelatedRecords)
            return AdminUserDeletionResult.HasRelatedRecords;

        var result = await _userManager.DeleteAsync(user);
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(e => e.Description)));

        return AdminUserDeletionResult.Deleted;
    }
}
