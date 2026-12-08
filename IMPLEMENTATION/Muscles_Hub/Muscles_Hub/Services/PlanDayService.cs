using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.PlanDays;
using Muscles_Hub.DTOs.PlanExercises;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class PlanDayService : IPlanDayService
{
    private readonly ApplicationDbContext _context;

    public PlanDayService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<PlanDayResponseDto>> GetPlanDaysAsync(int planId, int userId, string role)
    {
        var hasAccess = await _context.CoachingPlans.AnyAsync(p => p.Id == planId &&
            ((role == "Coach" && p.CoachId == userId) || (role == "Trainee" && p.TraineeId == userId)));
        if (!hasAccess) throw new KeyNotFoundException("Coaching plan not found.");

        return await _context.PlanDays
            .AsNoTracking()
            .Where(d => d.CoachingPlanId == planId &&
                ((role == "Coach" && d.CoachingPlan.CoachId == userId) || (role == "Trainee" && d.CoachingPlan.TraineeId == userId)))
            .OrderBy(d => d.Order)
            .Select(d => new PlanDayResponseDto
            {
                Id = d.Id,
                CoachingPlanId = d.CoachingPlanId,
                Name = d.Name,
                Order = d.Order,
                SessionsPerWeek = d.SessionsPerWeek,
                PlanExercises = d.PlanExercises.OrderBy(pe => pe.Order)
                    .Select(pe => new PlanExerciseResponseDto
                    {
                        Id = pe.Id,
                        PlanDayId = pe.PlanDayId,
                        ExerciseId = pe.ExerciseId,
                        ExerciseName = pe.Exercise.Name,
                        Sets = pe.Sets.OrderBy(set => set.SetNumber).Select(set => new PlanExerciseSetResponseDto
                        {
                            Id = set.Id,
                            SetNumber = set.SetNumber,
                            TargetMinReps = set.TargetMinReps,
                            TargetMaxReps = set.TargetMaxReps,
                            TargetWeightKg = set.TargetWeightKg
                        }).ToList(),
                        Order = pe.Order
                    }).ToList()
            })
            .ToListAsync();
    }

    public async Task<PlanDayResponseDto?> GetPlanDayByIdAsync(int planId, int dayId, int userId, string role)
    {
        var day = await _context.PlanDays
            .AsNoTracking()
            .Include(d => d.PlanExercises)
                .ThenInclude(pe => pe.Exercise)
            .Include(d => d.PlanExercises)
                .ThenInclude(pe => pe.Sets)
            .FirstOrDefaultAsync(d => d.Id == dayId && d.CoachingPlanId == planId &&
                ((role == "Coach" && d.CoachingPlan.CoachId == userId) || (role == "Trainee" && d.CoachingPlan.TraineeId == userId)));

        if (day == null) return null;

        return new PlanDayResponseDto
        {
            Id = day.Id,
            CoachingPlanId = day.CoachingPlanId,
            Name = day.Name,
            Order = day.Order,
            SessionsPerWeek = day.SessionsPerWeek,
            PlanExercises = day.PlanExercises
                .OrderBy(pe => pe.Order)
                .Select(pe => new PlanExerciseResponseDto
                {
                    Id = pe.Id,
                    PlanDayId = pe.PlanDayId,
                    ExerciseId = pe.ExerciseId,
                    ExerciseName = pe.Exercise?.Name ?? string.Empty,
                    Sets = pe.Sets.OrderBy(set => set.SetNumber).Select(set => new PlanExerciseSetResponseDto
                    {
                        Id = set.Id,
                        SetNumber = set.SetNumber,
                        TargetMinReps = set.TargetMinReps,
                        TargetMaxReps = set.TargetMaxReps,
                        TargetWeightKg = set.TargetWeightKg
                    }).ToList(),
                    Order = pe.Order
                }).ToList()
        };
    }

    public async Task<PlanDayResponseDto> CreatePlanDayAsync(int planId, CreatePlanDayDto dto, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && p.CoachId == coachId);

        if (plan == null)
        {
            throw new InvalidOperationException("Coaching plan not found or unauthorized.");
        }

        if (plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Workout days can only be added to plans in Draft status.");
        }

        var orderExists = await _context.PlanDays.AnyAsync(d => d.CoachingPlanId == planId && d.Order == dto.Order);
        if (orderExists)
        {
            throw new InvalidOperationException($"A day with order {dto.Order} already exists in this plan.");
        }

        var day = new PlanDay
        {
            CoachingPlanId = planId,
            Name = dto.Name,
            Order = dto.Order,
            SessionsPerWeek = dto.SessionsPerWeek
        };

        _context.PlanDays.Add(day);
        await _context.SaveChangesAsync();

        return new PlanDayResponseDto
        {
            Id = day.Id,
            CoachingPlanId = day.CoachingPlanId,
            Name = day.Name,
            Order = day.Order,
            SessionsPerWeek = day.SessionsPerWeek,
            PlanExercises = new List<PlanExerciseResponseDto>()
        };
    }

    public async Task<PlanDayResponseDto?> UpdatePlanDayAsync(int planId, int dayId, UpdatePlanDayDto dto, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && p.CoachId == coachId);

        if (plan == null || plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Days can only be edited while the plan is in Draft status.");
        }

        var day = await _context.PlanDays
            .Include(d => d.PlanExercises)
                .ThenInclude(pe => pe.Exercise)
            .Include(d => d.PlanExercises)
                .ThenInclude(pe => pe.Sets)
            .FirstOrDefaultAsync(d => d.Id == dayId && d.CoachingPlanId == planId);

        if (day == null) return null;

        var orderConflict = await _context.PlanDays
            .AnyAsync(d => d.CoachingPlanId == planId && d.Id != dayId && d.Order == dto.Order);
        if (orderConflict)
        {
            throw new InvalidOperationException($"Another day with order {dto.Order} already exists in this plan.");
        }

        day.Name = dto.Name;
        day.Order = dto.Order;
        day.SessionsPerWeek = dto.SessionsPerWeek;

        await _context.SaveChangesAsync();

        return new PlanDayResponseDto
        {
            Id = day.Id,
            CoachingPlanId = day.CoachingPlanId,
            Name = day.Name,
            Order = day.Order,
            SessionsPerWeek = day.SessionsPerWeek,
            PlanExercises = day.PlanExercises.Select(pe => new PlanExerciseResponseDto
            {
                Id = pe.Id,
                PlanDayId = pe.PlanDayId,
                ExerciseId = pe.ExerciseId,
                ExerciseName = pe.Exercise?.Name ?? string.Empty,
                Sets = pe.Sets.OrderBy(set => set.SetNumber).Select(set => new PlanExerciseSetResponseDto
                {
                    Id = set.Id,
                    SetNumber = set.SetNumber,
                    TargetMinReps = set.TargetMinReps,
                    TargetMaxReps = set.TargetMaxReps,
                    TargetWeightKg = set.TargetWeightKg
                }).ToList(),
                Order = pe.Order
            }).ToList()
        };
    }

    public async Task<bool> DeletePlanDayAsync(int planId, int dayId, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && p.CoachId == coachId);

        if (plan == null || plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Workout days can only be removed while the plan is in Draft status.");
        }

        var day = await _context.PlanDays
            .FirstOrDefaultAsync(d => d.Id == dayId && d.CoachingPlanId == planId);

        if (day == null) return false;

        // Restrictive delete: Cannot delete if referenced by workout history
        var hasSessions = await _context.WorkoutSessions.AnyAsync(ws => ws.PlanDayId == dayId);
        if (hasSessions)
        {
            throw new InvalidOperationException("Cannot delete a workout day that has workout session history.");
        }

        _context.PlanDays.Remove(day);
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<PlanExerciseResponseDto> AddExerciseToDayAsync(int planId, int dayId, AddPlanExerciseDto dto, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && p.CoachId == coachId);

        if (plan == null || plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Exercises can only be added to days while the plan is in Draft status.");
        }

        var day = await _context.PlanDays.FirstOrDefaultAsync(d => d.Id == dayId && d.CoachingPlanId == planId);
        if (day == null)
        {
            throw new InvalidOperationException("Target plan day not found.");
        }

        var exercise = await _context.Exercises.FirstOrDefaultAsync(e => e.Id == dto.ExerciseId && e.CreatedByCoachId == coachId);
        if (exercise == null)
        {
            throw new InvalidOperationException("Exercise does not exist.");
        }

        // Unique exercise per day constraint
        var duplicateExercise = await _context.PlanExercises
            .AnyAsync(pe => pe.PlanDayId == dayId && pe.ExerciseId == dto.ExerciseId);
        if (duplicateExercise)
        {
            throw new InvalidOperationException("This exercise is already added to this workout day.");
        }

        ValidateSetNumbers(dto.Sets);

        var planExercise = new PlanExercise
        {
            PlanDayId = dayId,
            ExerciseId = dto.ExerciseId,
            Order = dto.Order,
            Sets = dto.Sets.Select(set => new PlanExerciseSet
            {
                SetNumber = set.SetNumber,
                TargetMinReps = set.TargetMinReps,
                TargetMaxReps = set.TargetMaxReps,
                TargetWeightKg = set.TargetWeightKg
            }).ToList()
        };

        _context.PlanExercises.Add(planExercise);
        await _context.SaveChangesAsync();

        return new PlanExerciseResponseDto
        {
            Id = planExercise.Id,
            PlanDayId = planExercise.PlanDayId,
            ExerciseId = planExercise.ExerciseId,
            ExerciseName = exercise.Name,
            Sets = MapSets(planExercise.Sets),
            Order = planExercise.Order
        };
    }

    public async Task<PlanExerciseResponseDto?> UpdatePlanExerciseAsync(int planId, int dayId, int planExerciseId, UpdatePlanExerciseDto dto, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && (coachId == 0 || p.CoachId == coachId));

        if (plan == null || plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Prescriptions can only be updated while the plan is in Draft status.");
        }

        var pe = await _context.PlanExercises
            .Include(x => x.Exercise)
            .Include(x => x.Sets)
            .FirstOrDefaultAsync(x => x.Id == planExerciseId && x.PlanDayId == dayId && x.PlanDay.CoachingPlanId == planId);

        if (pe == null) return null;

        ValidateSetNumbers(dto.Sets);

        var hasPerformance = await _context.ExercisePerformances
            .AnyAsync(ep => ep.PlanExerciseSet.PlanExerciseId == planExerciseId);
        if (hasPerformance)
        {
            throw new InvalidOperationException("Prescribed sets with recorded performance cannot be replaced.");
        }

        _context.PlanExerciseSets.RemoveRange(pe.Sets);
        pe.Sets.Clear();
        foreach (var set in dto.Sets)
        {
            pe.Sets.Add(new PlanExerciseSet
            {
                SetNumber = set.SetNumber,
                TargetMinReps = set.TargetMinReps,
                TargetMaxReps = set.TargetMaxReps,
                TargetWeightKg = set.TargetWeightKg
            });
        }
        pe.Order = dto.Order;

        await _context.SaveChangesAsync();

        return new PlanExerciseResponseDto
        {
            Id = pe.Id,
            PlanDayId = pe.PlanDayId,
            ExerciseId = pe.ExerciseId,
            ExerciseName = pe.Exercise?.Name ?? string.Empty,
            Sets = MapSets(pe.Sets),
            Order = pe.Order
        };
    }

    public async Task<bool> RemovePlanExerciseAsync(int planId, int dayId, int planExerciseId, int coachId)
    {
        var plan = await _context.CoachingPlans
            .FirstOrDefaultAsync(p => p.Id == planId && (coachId == 0 || p.CoachId == coachId));

        if (plan == null || plan.Status != PlanStatus.Draft)
        {
            throw new InvalidOperationException("Prescriptions can only be removed while the plan is in Draft status.");
        }

        var pe = await _context.PlanExercises
            .FirstOrDefaultAsync(x => x.Id == planExerciseId && x.PlanDayId == dayId && x.PlanDay.CoachingPlanId == planId);

        if (pe == null) return false;

        // Restrictive delete: Cannot delete if performance history references it
        var hasPerformance = await _context.ExercisePerformances
            .AnyAsync(ep => ep.PlanExerciseSet.PlanExerciseId == planExerciseId);
        if (hasPerformance)
        {
            throw new InvalidOperationException("Cannot remove prescribed exercise that has recorded performance history.");
        }

        _context.PlanExercises.Remove(pe);
        await _context.SaveChangesAsync();
        return true;
    }

    private static void ValidateSetNumbers(IReadOnlyCollection<PlanExerciseSetDto> sets)
    {
        if (sets == null || sets.Count == 0)
        {
            throw new ArgumentException("At least one prescribed set is required.");
        }

        if (sets.Select(set => set.SetNumber).Distinct().Count() != sets.Count)
        {
            throw new ArgumentException("Set numbers must be unique within an exercise prescription.");
        }
    }

    private static List<PlanExerciseSetResponseDto> MapSets(IEnumerable<PlanExerciseSet> sets) => sets
        .OrderBy(set => set.SetNumber)
        .Select(set => new PlanExerciseSetResponseDto
        {
            Id = set.Id,
            SetNumber = set.SetNumber,
            TargetMinReps = set.TargetMinReps,
            TargetMaxReps = set.TargetMaxReps,
            TargetWeightKg = set.TargetWeightKg
        })
        .ToList();
}
