using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Progress;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

internal sealed record CompletedPlanWorkoutSession(int Id, int PlanDayId, DateTime CompletedAtUtc);
internal sealed record SetPerformanceRow(int SessionId, int PlanDayId, int PlanExerciseSetId, int ActualReps, decimal ActualWeightKg);

public class ProgressService : IProgressService
{
    private readonly ApplicationDbContext _context;

    public ProgressService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<ProgressSummaryDto> GetSummaryAsync(int traineeId)
    {
        var trainee = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == traineeId);

        var totalSessions = await _context.WorkoutSessions
            .AsNoTracking()
            .CountAsync(s => s.TraineeId == traineeId && s.Status == SessionStatus.Completed);

        var activePlans = await _context.CoachingPlans
            .AsNoTracking()
            .CountAsync(p => p.TraineeId == traineeId && p.Status == PlanStatus.Active);

        var lastSessionDate = await _context.WorkoutSessions
            .AsNoTracking()
            .Where(s => s.TraineeId == traineeId && s.Status == SessionStatus.Completed)
            .OrderByDescending(s => s.CompletedAtUtc)
            .Select(s => s.CompletedAtUtc)
            .FirstOrDefaultAsync();

        return new ProgressSummaryDto
        {
            TraineeId = traineeId,
            TraineeName = trainee?.FullName ?? "Trainee",
            TotalSessionsCompleted = totalSessions,
            ActivePlansCount = activePlans,
            LastSessionDateUtc = lastSessionDate
        };
    }

    public async Task<PlanProgressDto?> GetPlanProgressAsync(int planId, int userId, string role)
    {
        var plan = await _context.CoachingPlans
            .AsNoTracking()
            .Include(p => p.PlanDays)
            .FirstOrDefaultAsync(p => p.Id == planId &&
                ((role == "Trainee" && p.TraineeId == userId) || (role == "Coach" && p.CoachId == userId)));

        if (plan == null) return null;

        var startUtc = plan.StartDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var endExclusiveUtc = plan.EndDate == DateOnly.MaxValue
            ? DateTime.MaxValue
            : plan.EndDate.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var completedSessions = await _context.WorkoutSessions
            .AsNoTracking()
            .Where(s => s.CoachingPlanId == planId
                && s.PlanDay.CoachingPlanId == planId
                && s.Status == SessionStatus.Completed
                && s.CompletedAtUtc.HasValue
                && s.CompletedAtUtc.Value >= startUtc
                && s.CompletedAtUtc.Value < endExclusiveUtc)
            .Select(s => new CompletedWorkoutSession(s.Id, s.PlanDayId, s.CompletedAtUtc!.Value))
            .ToListAsync();

        var adherenceMetrics = PlanAdherenceCalculator.Calculate(plan.StartDate, plan.EndDate, plan.PlanDays.ToList(), completedSessions);

        var totalDays = plan.PlanDays.Count;

        return new PlanProgressDto
        {
            CoachingPlanId = plan.Id,
            PlanName = plan.Name,
            TotalDays = totalDays,
            ExpectedSessions = adherenceMetrics.ExpectedSessions,
            CompletedSessionsCount = adherenceMetrics.CompletedSessionsCount,
            SessionsCreditedTowardAdherence = adherenceMetrics.SessionsCreditedTowardAdherence,
            ExtraSessionsCount = adherenceMetrics.ExtraSessionsCount,
            AdherencePercentage = adherenceMetrics.AdherencePercentage
        };
    }

    public async Task<PlanOverloadRecommendationsDto?> GetPlanOverloadRecommendationsAsync(int planId, int userId, string role)
    {
        var plan = await _context.CoachingPlans
            .AsNoTracking()
            .Include(p => p.PlanDays)
                .ThenInclude(day => day.PlanExercises)
                    .ThenInclude(exercise => exercise.Exercise)
            .Include(p => p.PlanDays)
                .ThenInclude(day => day.PlanExercises)
                    .ThenInclude(exercise => exercise.Sets)
            .FirstOrDefaultAsync(p => p.Id == planId &&
                ((role == "Trainee" && p.TraineeId == userId) || (role == "Coach" && p.CoachId == userId)));

        if (plan == null) return null;

        var response = new PlanOverloadRecommendationsDto
        {
            CoachingPlanId = plan.Id,
            PlanName = plan.Name,
            RequiredConsecutiveSuccessfulSessions = PlanOverloadRecommendationCalculator.RequiredConsecutiveSuccessfulSessions
        };

        if (plan.Status != PlanStatus.Active)
        {
            response.IsAvailable = false;
            response.Message = "Recommendations are available only for Active plans, where prescriptions are stable. No prescription was changed.";
            return response;
        }

        var prescribedExercises = plan.PlanDays
            .Where(day => day.CoachingPlanId == plan.Id)
            .SelectMany(day => day.PlanExercises
                .Where(exercise => exercise.PlanDayId == day.Id && exercise.Sets.Count > 0)
                .Select(exercise => new { DayId = day.Id, Exercise = exercise }))
            .ToList();
        var prescribedSetIds = prescribedExercises
            .SelectMany(item => item.Exercise.Sets)
            .Select(set => set.Id)
            .Distinct()
            .ToList();
        var planDayIds = prescribedExercises.Select(item => item.DayId).Distinct().ToList();

        if (prescribedSetIds.Count == 0)
        {
            response.IsAvailable = true;
            response.Message = "This plan has no prescribed sets to evaluate.";
            return response;
        }

        var startUtc = plan.StartDate.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        var endExclusiveUtc = plan.EndDate == DateOnly.MaxValue
            ? DateTime.MaxValue
            : plan.EndDate.AddDays(1).ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);

        var completedSessions = await _context.WorkoutSessions
            .AsNoTracking()
            .Where(session => session.CoachingPlanId == plan.Id
                && session.PlanDay.CoachingPlanId == plan.Id
                && session.TraineeId == plan.TraineeId
                && session.CoachingPlan.TraineeId == plan.TraineeId
                && planDayIds.Contains(session.PlanDayId)
                && session.Status == SessionStatus.Completed
                && session.CompletedAtUtc.HasValue
                && session.CompletedAtUtc.Value >= startUtc
                && session.CompletedAtUtc.Value < endExclusiveUtc)
            .Select(session => new CompletedPlanWorkoutSession(
                session.Id,
                session.PlanDayId,
                session.CompletedAtUtc!.Value))
            .ToListAsync();

        var recentSessionsByDay = completedSessions
            .GroupBy(session => session.PlanDayId)
            .ToDictionary(
                group => group.Key,
                group => group
                    .OrderByDescending(session => session.CompletedAtUtc)
                    .ThenByDescending(session => session.Id)
                    .Take(PlanOverloadRecommendationCalculator.RequiredConsecutiveSuccessfulSessions)
                    .ToList());
        var recentSessionIds = recentSessionsByDay.Values
            .SelectMany(sessions => sessions)
            .Select(session => session.Id)
            .Distinct()
            .ToList();

        var performanceRows = recentSessionIds.Count == 0
            ? new List<SetPerformanceRow>()
            : await _context.ExercisePerformances
                .AsNoTracking()
                .Where(performance => recentSessionIds.Contains(performance.WorkoutSessionId)
                    && prescribedSetIds.Contains(performance.PlanExerciseSetId)
                    && performance.WorkoutSession.CoachingPlanId == plan.Id
                    && performance.WorkoutSession.TraineeId == plan.TraineeId
                    && performance.WorkoutSession.PlanDay.CoachingPlanId == plan.Id
                    && performance.PlanExerciseSet.PlanExercise.PlanDayId == performance.WorkoutSession.PlanDayId
                    && performance.PlanExerciseSet.PlanExercise.PlanDay.CoachingPlanId == plan.Id)
                .Select(performance => new SetPerformanceRow(
                    performance.WorkoutSessionId,
                    performance.WorkoutSession.PlanDayId,
                    performance.PlanExerciseSetId,
                    performance.ActualReps,
                    performance.ActualWeightKg))
                .ToListAsync();

        var performancesBySessionAndSet = performanceRows
            .GroupBy(row => (row.SessionId, row.PlanExerciseSetId))
            .ToDictionary(group => group.Key, group => group.ToList());

        foreach (var item in prescribedExercises.OrderBy(item => item.Exercise.Order))
        {
            recentSessionsByDay.TryGetValue(item.DayId, out var daySessions);
            daySessions ??= new List<CompletedPlanWorkoutSession>();

            foreach (var prescribedSet in item.Exercise.Sets.OrderBy(set => set.SetNumber))
            {
                var observations = new List<CompletedSetObservation>();
                foreach (var session in daySessions)
                {
                    performancesBySessionAndSet.TryGetValue((session.Id, prescribedSet.Id), out var matchingRows);
                    matchingRows ??= new List<SetPerformanceRow>();
                    var matching = matchingRows.Count == 1 ? matchingRows[0] : null;
                    observations.Add(new CompletedSetObservation(
                        session.Id,
                        session.CompletedAtUtc,
                        matchingRows.Count,
                        matching?.ActualReps,
                        matching?.ActualWeightKg));
                }

                response.Recommendations.Add(PlanOverloadRecommendationCalculator.Calculate(
                    prescribedSet,
                    item.Exercise.Exercise.Name,
                    observations));
            }
        }

        response.IsAvailable = true;
        response.Message = "Recommendations use the latest three completed sessions for each workout day. A coach must review any increase; active prescriptions are never changed automatically.";
        return response;
    }
}
