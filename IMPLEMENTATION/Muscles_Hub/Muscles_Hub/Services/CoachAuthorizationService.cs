using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class CoachAuthorizationService : ICoachAuthorizationService
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public CoachAuthorizationService(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    public static bool IsAccountActive(ApplicationUser? user)
    {
        if (user == null) return false;
        if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTimeOffset.UtcNow)
            return false;
        return true;
    }

    public async Task<bool> IsCoachAuthorizedForTraineeAsync(int coachId, int traineeId)
    {
        // 1. Caller must retain the Coach role and active status
        var coach = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == coachId);
        if (coach == null || !IsAccountActive(coach))
            return false;

        var isCoach = await (from ur in _context.UserRoles
                             join r in _context.Roles on ur.RoleId equals r.Id
                             where ur.UserId == coachId && r.Name == "Coach"
                             select ur.UserId).AnyAsync();

        if (!isCoach)
            return false;

        // 2. Query authoritative relationship record for this specific pair
        var relationship = await _context.CoachTraineeRelationships
            .AsNoTracking()
            .Where(r => r.CoachId == coachId && r.TraineeId == traineeId)
            .OrderByDescending(r => r.StartedAtUtc)
            .FirstOrDefaultAsync();

        if (relationship != null)
        {
            // Explicit relationship is authoritative:
            // Active -> GRANTED.
            // Terminated / Transferred -> DENIED (Legacy plans CANNOT bypass this).
            return relationship.Status == RelationshipStatus.Active;
        }

        // 3. Check if Trainee currently has an Active Coach
        var traineeHasOtherActiveCoach = await _context.CoachTraineeRelationships
            .AsNoTracking()
            .AnyAsync(r => r.TraineeId == traineeId && r.CoachId != coachId && r.Status == RelationshipStatus.Active);

        if (traineeHasOtherActiveCoach)
            return false;

        // 4. Transitional fallback for unmigrated legacy pairs only
        var hasLegacyPlan = await _context.CoachingPlans
            .AsNoTracking()
            .AnyAsync(p => p.CoachId == coachId && p.TraineeId == traineeId);

        return hasLegacyPlan;
    }
}
