using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Plans;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class CoachingPlanService : ICoachingPlanService
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;

    public CoachingPlanService(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
    {
        _context = context;
        _userManager = userManager;
    }

    public async Task<IEnumerable<CoachingPlanResponseDto>> GetPlansAsync(int userId, string role)
    {
        var query = _context.CoachingPlans
            .AsNoTracking()
            .Include(p => p.Coach)
            .Include(p => p.Trainee)
            .Include(p => p.PlanDays)
            .AsQueryable();

        if (role == "Coach" && userId > 0)
        {
            query = query.Where(p => p.CoachId == userId);
        }
        else if (role == "Trainee" && userId > 0)
        {
            query = query.Where(p => p.TraineeId == userId);
        }
        else
        {
            query = query.Where(_ => false);
        }

        return await query
            .OrderByDescending(p => p.CreatedAtUtc)
            .Select(p => new CoachingPlanResponseDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                CoachId = p.CoachId,
                CoachName = p.Coach != null ? p.Coach.FullName : string.Empty,
                TraineeId = p.TraineeId,
                TraineeName = p.Trainee != null ? p.Trainee.FullName : string.Empty,
                StartDate = p.StartDate,
                EndDate = p.EndDate,
                Status = p.Status,
                CreatedAtUtc = p.CreatedAtUtc,
                DaysCount = p.PlanDays.Count
            })
            .ToListAsync();
    }

    public async Task<CoachingPlanResponseDto?> GetPlanByIdAsync(int id, int userId, string role)
    {
        var plan = await _context.CoachingPlans
            .AsNoTracking()
            .Include(p => p.Coach)
            .Include(p => p.Trainee)
            .Include(p => p.PlanDays)
            .FirstOrDefaultAsync(p => p.Id == id &&
                ((role == "Coach" && p.CoachId == userId) || (role == "Trainee" && p.TraineeId == userId)));

        if (plan == null) return null;

        return new CoachingPlanResponseDto
        {
            Id = plan.Id,
            Name = plan.Name,
            Description = plan.Description,
            CoachId = plan.CoachId,
            CoachName = plan.Coach?.FullName ?? string.Empty,
            TraineeId = plan.TraineeId,
            TraineeName = plan.Trainee?.FullName ?? string.Empty,
            StartDate = plan.StartDate,
            EndDate = plan.EndDate,
            Status = plan.Status,
            CreatedAtUtc = plan.CreatedAtUtc,
            DaysCount = plan.PlanDays.Count
        };
    }

    public async Task<CoachingPlanResponseDto> CreatePlanAsync(CreateCoachingPlanDto dto, int coachId)
    {
        var trainee = await _userManager.FindByIdAsync(dto.TraineeId.ToString());
        if (trainee == null || !await _userManager.IsInRoleAsync(trainee, "Trainee"))
        {
            throw new ArgumentException("The selected account is not a registered trainee.");
        }

        if (dto.StartDate > dto.EndDate)
        {
            throw new ArgumentException("StartDate must be earlier than or equal to EndDate.");
        }

        var plan = new CoachingPlan
        {
            Name = dto.Name,
            Description = dto.Description,
            CoachId = coachId,
            TraineeId = dto.TraineeId,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            Status = PlanStatus.Draft,
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.CoachingPlans.Add(plan);
        await _context.SaveChangesAsync();

        return new CoachingPlanResponseDto
        {
            Id = plan.Id,
            Name = plan.Name,
            Description = plan.Description,
            CoachId = plan.CoachId,
            CoachName = string.Empty,
            TraineeId = plan.TraineeId,
            TraineeName = string.Empty,
            StartDate = plan.StartDate,
            EndDate = plan.EndDate,
            Status = plan.Status,
            CreatedAtUtc = plan.CreatedAtUtc,
            DaysCount = 0
        };
    }

    public async Task<CoachingPlanResponseDto?> UpdatePlanAsync(int id, UpdateCoachingPlanDto dto, int coachId)
    {
        var plan = await _context.CoachingPlans
            .Include(p => p.PlanDays)
            .FirstOrDefaultAsync(p => p.Id == id && p.CoachId == coachId);

        if (plan == null) return null;

        if (plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Only plans in Draft status can be edited.");
        }

        if (dto.StartDate > dto.EndDate)
        {
            throw new ArgumentException("StartDate must be earlier than or equal to EndDate.");
        }

        plan.Name = dto.Name;
        plan.Description = dto.Description;
        plan.StartDate = dto.StartDate;
        plan.EndDate = dto.EndDate;

        await _context.SaveChangesAsync();

        return new CoachingPlanResponseDto
        {
            Id = plan.Id,
            Name = plan.Name,
            Description = plan.Description,
            CoachId = plan.CoachId,
            TraineeId = plan.TraineeId,
            StartDate = plan.StartDate,
            EndDate = plan.EndDate,
            Status = plan.Status,
            CreatedAtUtc = plan.CreatedAtUtc,
            DaysCount = plan.PlanDays.Count
        };
    }

    public async Task<bool> ActivatePlanAsync(int id, int coachId)
    {
        var plan = await _context.CoachingPlans
            .Include(p => p.PlanDays)
                .ThenInclude(d => d.PlanExercises)
                    .ThenInclude(pe => pe.Sets)
            .FirstOrDefaultAsync(p => p.Id == id && p.CoachId == coachId);

        if (plan == null) return false;

        if (plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Only Draft plans can be activated.");
        }

        // Every day must have at least one prescribed exercise before activation.
        if (!plan.PlanDays.Any() || plan.PlanDays.Any(d =>
                !d.PlanExercises.Any() || d.PlanExercises.Any(pe => !pe.Sets.Any())))
        {
            throw new InvalidOperationException("A plan must contain workout days, and every day must contain exercises with at least one prescribed set each.");
        }

        plan.Status = PlanStatus.Active;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> CancelPlanAsync(int id, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == id && p.CoachId == coachId);

        if (plan == null) return false;

        if (plan.Status == PlanStatus.Completed)
        {
            throw new InvalidOperationException("Completed plans cannot be cancelled.");
        }

        plan.Status = PlanStatus.Cancelled;
        await _context.SaveChangesAsync();
        return true;
    }
}
