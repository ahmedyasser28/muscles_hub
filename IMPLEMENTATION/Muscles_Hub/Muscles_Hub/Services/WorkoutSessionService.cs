using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Performance;
using Muscles_Hub.DTOs.Sessions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class WorkoutSessionService : IWorkoutSessionService
{
    private readonly ApplicationDbContext _context;

    public WorkoutSessionService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<WorkoutSessionResponseDto> StartSessionAsync(int planId, int dayId, int traineeId)
    {
        var plan = await _context.CoachingPlans
            .Include(p => p.PlanDays)
            .FirstOrDefaultAsync(p => p.Id == planId && p.TraineeId == traineeId);

        if (plan == null)
        {
            throw new KeyNotFoundException("Coaching plan not found.");
        }

        if (plan.Status != PlanStatus.Active)
        {
            throw new InvalidOperationException("Workout sessions can only be started for Active coaching plans.");
        }

        // Cross-entity integrity: Verify day belongs to plan
        var day = plan.PlanDays.FirstOrDefault(d => d.Id == dayId);
        if (day == null)
        {
            throw new InvalidOperationException("The specified workout day does not belong to this coaching plan.");
        }

        var session = new WorkoutSession
        {
            CoachingPlanId = planId,
            PlanDayId = dayId,
            TraineeId = traineeId,
            StartedAtUtc = DateTime.UtcNow,
            Status = SessionStatus.InProgress
        };

        _context.WorkoutSessions.Add(session);
        await _context.SaveChangesAsync();

        return new WorkoutSessionResponseDto
        {
            Id = session.Id,
            CoachingPlanId = session.CoachingPlanId,
            PlanDayId = session.PlanDayId,
            PlanDayName = day.Name,
            TraineeId = session.TraineeId,
            StartedAtUtc = session.StartedAtUtc,
            CompletedAtUtc = session.CompletedAtUtc,
            Status = session.Status,
            Performances = new List<ExercisePerformanceResponseDto>()
        };
    }

    public async Task<IEnumerable<WorkoutSessionResponseDto>> GetSessionsAsync(int userId, string role)
    {
        var query = _context.WorkoutSessions
            .AsNoTracking()
            .Where(s => s.PlanDay.CoachingPlanId == s.CoachingPlanId && s.CoachingPlan.TraineeId == s.TraineeId)
            .Include(s => s.PlanDay)
            .Include(s => s.ExercisePerformances)
                .ThenInclude(ep => ep.PlanExerciseSet)
                    .ThenInclude(set => set.PlanExercise)
                        .ThenInclude(pe => pe.Exercise)
            .AsQueryable();

        if (role == "Trainee" && userId > 0)
        {
            query = query.Where(s => s.TraineeId == userId);
        }
        else if (role == "Coach" && userId > 0)
        {
            query = query.Where(s => s.CoachingPlan.CoachId == userId);
        }
        else
        {
            query = query.Where(_ => false);
        }

        return await query
            .OrderByDescending(s => s.StartedAtUtc)
            .Select(s => new WorkoutSessionResponseDto
            {
                Id = s.Id,
                CoachingPlanId = s.CoachingPlanId,
                PlanDayId = s.PlanDayId,
                PlanDayName = s.PlanDay != null ? s.PlanDay.Name : string.Empty,
                TraineeId = s.TraineeId,
                StartedAtUtc = s.StartedAtUtc,
                CompletedAtUtc = s.CompletedAtUtc,
                Status = s.Status,
                Performances = s.ExercisePerformances
                    .Where(ep => ep.PlanExerciseSet.PlanExercise.PlanDayId == s.PlanDayId)
                    .OrderBy(ep => ep.PlanExerciseSet.PlanExerciseId)
                    .ThenBy(ep => ep.PlanExerciseSet.SetNumber)
                    .Select(ep => new ExercisePerformanceResponseDto
                    {
                        Id = ep.Id,
                        WorkoutSessionId = ep.WorkoutSessionId,
                        PlanExerciseSetId = ep.PlanExerciseSetId,
                        PlanExerciseId = ep.PlanExerciseSet.PlanExerciseId,
                        ExerciseName = ep.PlanExerciseSet.PlanExercise.Exercise.Name,
                        SetNumber = ep.PlanExerciseSet.SetNumber,
                        ActualReps = ep.ActualReps,
                        ActualWeightKg = ep.ActualWeightKg
                    }).ToList()
            })
            .ToListAsync();
    }

    public async Task<WorkoutSessionResponseDto?> GetSessionByIdAsync(int id, int userId, string role)
    {
        var query = _context.WorkoutSessions.AsNoTracking().AsQueryable();
        if (role == "Trainee" && userId > 0)
            query = query.Where(s => s.TraineeId == userId);
        else if (role == "Coach" && userId > 0)
            query = query.Where(s => s.CoachingPlan.CoachId == userId);
        else
            return null;

        var session = await query
            .AsNoTracking()
            .Where(s => s.PlanDay.CoachingPlanId == s.CoachingPlanId && s.CoachingPlan.TraineeId == s.TraineeId)
            .Include(s => s.PlanDay)
            .Include(s => s.ExercisePerformances)
                .ThenInclude(ep => ep.PlanExerciseSet)
                    .ThenInclude(set => set.PlanExercise)
                        .ThenInclude(pe => pe.Exercise)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (session == null) return null;

        return new WorkoutSessionResponseDto
        {
            Id = session.Id,
            CoachingPlanId = session.CoachingPlanId,
            PlanDayId = session.PlanDayId,
            PlanDayName = session.PlanDay?.Name ?? string.Empty,
            TraineeId = session.TraineeId,
            StartedAtUtc = session.StartedAtUtc,
            CompletedAtUtc = session.CompletedAtUtc,
            Status = session.Status,
            Performances = session.ExercisePerformances
                .Where(ep => ep.PlanExerciseSet.PlanExercise.PlanDayId == session.PlanDayId)
                .OrderBy(ep => ep.PlanExerciseSet.PlanExerciseId)
                .ThenBy(ep => ep.PlanExerciseSet.SetNumber)
                .Select(ep => new ExercisePerformanceResponseDto
                {
                    Id = ep.Id,
                    WorkoutSessionId = ep.WorkoutSessionId,
                    PlanExerciseSetId = ep.PlanExerciseSetId,
                    PlanExerciseId = ep.PlanExerciseSet.PlanExerciseId,
                    ExerciseName = ep.PlanExerciseSet.PlanExercise.Exercise.Name,
                    SetNumber = ep.PlanExerciseSet.SetNumber,
                    ActualReps = ep.ActualReps,
                    ActualWeightKg = ep.ActualWeightKg
                }).ToList()
        };
    }

    public async Task<SessionReportDto?> GetSessionReportAsync(int id, int userId, string role)
    {
        var query = _context.WorkoutSessions.AsNoTracking().AsQueryable();
        if (role == "Trainee" && userId > 0)
            query = query.Where(s => s.TraineeId == userId);
        else if (role == "Coach" && userId > 0)
            query = query.Where(s => s.CoachingPlan.CoachId == userId);
        else
            return null;

        var session = await query
            .Include(s => s.PlanDay)
                .ThenInclude(day => day.PlanExercises)
                    .ThenInclude(exercise => exercise.Exercise)
            .Include(s => s.PlanDay)
                .ThenInclude(day => day.PlanExercises)
                    .ThenInclude(exercise => exercise.Sets)
            .Include(s => s.ExercisePerformances)
            .FirstOrDefaultAsync(s => s.Id == id
                && s.PlanDay.CoachingPlanId == s.CoachingPlanId
                && s.CoachingPlan.TraineeId == s.TraineeId);

        if (session == null) return null;

        var prescribedSets = session.PlanDay.PlanExercises
            .Where(exercise => exercise.PlanDayId == session.PlanDayId)
            .SelectMany(exercise => exercise.Sets)
            .ToList();
        var prescribedSetIds = prescribedSets.Select(set => set.Id).ToHashSet();
        var sessionPerformances = session.ExercisePerformances
            .Where(performance => performance.WorkoutSessionId == session.Id)
            .ToList();
        var associatedPerformanceGroups = sessionPerformances
            .Where(performance => prescribedSetIds.Contains(performance.PlanExerciseSetId))
            .GroupBy(performance => performance.PlanExerciseSetId)
            .ToList();
        var performancesBySetId = associatedPerformanceGroups
            .Where(group => group.Count() == 1)
            .ToDictionary(group => group.Key, group => group.Single());
        var unmatchedOrDuplicateRecordsCount = sessionPerformances.Count - performancesBySetId.Count;

        var exerciseReports = session.PlanDay.PlanExercises
            .Where(exercise => exercise.PlanDayId == session.PlanDayId)
            .OrderBy(exercise => exercise.Order)
            .Select(exercise => new SessionExerciseReportDto
            {
                PlanExerciseId = exercise.Id,
                ExerciseName = exercise.Exercise.Name,
                Sets = exercise.Sets
                    .OrderBy(set => set.SetNumber)
                    .Select(set =>
                    {
                        performancesBySetId.TryGetValue(set.Id, out var performance);
                        var performanceDataValid = performance != null
                            && performance.ActualReps >= 0
                            && performance.ActualWeightKg >= 0m;
                        return new SessionSetReportDto
                        {
                            PlanExerciseSetId = set.Id,
                            SetNumber = set.SetNumber,
                            TargetMinReps = set.TargetMinReps,
                            TargetMaxReps = set.TargetMaxReps,
                            TargetWeightKg = set.TargetWeightKg,
                            RepComparisonTargetReps = performance == null ? null : set.TargetMinReps,
                            ActualReps = performance?.ActualReps,
                            ActualWeightKg = performance?.ActualWeightKg,
                            PerformanceRecordStatus = performance == null
                                ? "Missing"
                                : performanceDataValid ? "Recorded" : "InvalidData",
                            RepVariance = !performanceDataValid ? null : performance!.ActualReps - set.TargetMinReps,
                            IsPerformanceDataValid = performance == null ? null : performanceDataValid,
                            RepRangeResult = performance == null
                                ? null
                                : !performanceDataValid
                                    ? "InvalidData"
                                : performance.ActualReps < set.TargetMinReps
                                    ? "BelowRange"
                                    : performance.ActualReps > set.TargetMaxReps
                                        ? "AboveRange"
                                        : "WithinRange",
                            RepsWithinTarget = !performanceDataValid
                                ? null
                                : performance!.ActualReps >= set.TargetMinReps && performance.ActualReps <= set.TargetMaxReps,
                            WeightDifferenceKg = !performanceDataValid
                                ? null
                                : performance!.ActualWeightKg - set.TargetWeightKg,
                            ActualVolumeKgReps = !performanceDataValid
                                ? null
                                : performance!.ActualWeightKg * performance.ActualReps
                        };
                    }).ToList()
            }).ToList();

        var allSets = exerciseReports.SelectMany(exercise => exercise.Sets).ToList();
        var sessionMetrics = CalculateReportMetrics(allSets);
        foreach (var exerciseReport in exerciseReports)
        {
            CopyMetrics(exerciseReport, CalculateReportMetrics(exerciseReport.Sets));
        }

        var report = new SessionReportDto
        {
            SessionId = session.Id,
            CoachingPlanId = session.CoachingPlanId,
            PlanDayId = session.PlanDayId,
            PlanDayName = session.PlanDay.Name,
            Status = session.Status,
            ReportStatus = session.Status == SessionStatus.InProgress ? "Provisional" : "Completed",
            StartedAtUtc = session.StartedAtUtc,
            CompletedAtUtc = session.CompletedAtUtc,
            Exercises = exerciseReports
        };
        CopyMetrics(report, sessionMetrics);
        report.UnmatchedOrDuplicatePerformanceRecordsCount = unmatchedOrDuplicateRecordsCount;
        return report;
    }

    private static void CopyMetrics(SessionReportMetricsDto destination, SessionReportMetricsDto source)
    {
        destination.PrescribedSetsCount = source.PrescribedSetsCount;
        destination.RecordedSetsCount = source.RecordedSetsCount;
        destination.MissingSetsCount = source.MissingSetsCount;
        destination.InvalidPerformanceRecordsCount = source.InvalidPerformanceRecordsCount;
        destination.SetCompletionPercentage = source.SetCompletionPercentage;
        destination.SetsWithinRepTargetCount = source.SetsWithinRepTargetCount;
        destination.RepTargetCompliancePercentage = source.RepTargetCompliancePercentage;
        destination.RepAttainmentPercentage = source.RepAttainmentPercentage;
        destination.LoadComparedSetsCount = source.LoadComparedSetsCount;
        destination.LoadAttainmentPercentage = source.LoadAttainmentPercentage;
        destination.TargetVolumeMinKgReps = source.TargetVolumeMinKgReps;
        destination.TargetVolumeMaxKgReps = source.TargetVolumeMaxKgReps;
        destination.ActualVolumeKgReps = source.ActualVolumeKgReps;
    }

    private static SessionReportMetricsDto CalculateReportMetrics(IReadOnlyCollection<SessionSetReportDto> sets)
    {
        var recordedSets = sets.Where(set => set.IsPerformanceDataValid == true).ToList();
        var invalidRecordsCount = sets.Count(set => set.IsPerformanceDataValid == false);
        var withinRangeCount = recordedSets.Count(set => set.RepsWithinTarget == true);
        var loadComparedSets = recordedSets.Where(set => set.TargetWeightKg > 0m).ToList();
        var targetReps = recordedSets.Sum(set => (decimal)(set.RepComparisonTargetReps ?? 0));
        var targetLoad = loadComparedSets.Sum(set => set.TargetWeightKg);
        var actualLoad = loadComparedSets.Sum(set => set.ActualWeightKg ?? 0m);

        return new SessionReportMetricsDto
        {
            PrescribedSetsCount = sets.Count,
            RecordedSetsCount = recordedSets.Count,
            MissingSetsCount = sets.Count(set => set.PerformanceRecordStatus == "Missing"),
            InvalidPerformanceRecordsCount = invalidRecordsCount,
            SetCompletionPercentage = sets.Count == 0 ? 0m : RoundPercentage(recordedSets.Count * 100m / sets.Count),
            SetsWithinRepTargetCount = withinRangeCount,
            RepTargetCompliancePercentage = recordedSets.Count == 0
                ? 0m
                : RoundPercentage(withinRangeCount * 100m / recordedSets.Count),
            RepAttainmentPercentage = targetReps == 0m
                ? null
                : RoundPercentage(recordedSets.Sum(set => (decimal)(set.ActualReps ?? 0)) * 100m / targetReps),
            LoadComparedSetsCount = loadComparedSets.Count,
            LoadAttainmentPercentage = targetLoad == 0m
                ? null
                : RoundPercentage(actualLoad * 100m / targetLoad),
            TargetVolumeMinKgReps = sets.Sum(set => (decimal)set.TargetMinReps * set.TargetWeightKg),
            TargetVolumeMaxKgReps = sets.Sum(set => (decimal)set.TargetMaxReps * set.TargetWeightKg),
            ActualVolumeKgReps = recordedSets.Sum(set => set.ActualVolumeKgReps ?? 0m)
        };
    }

    private static decimal RoundPercentage(decimal value) =>
        Math.Round(value, 2, MidpointRounding.AwayFromZero);

    public async Task<WorkoutSessionResponseDto?> CompleteSessionAsync(int id, CompleteWorkoutSessionDto dto, int traineeId)
    {
        var session = await _context.WorkoutSessions
            .Include(s => s.PlanDay)
            .Include(s => s.CoachingPlan)
            .Include(s => s.ExercisePerformances)
                .ThenInclude(ep => ep.PlanExerciseSet)
                    .ThenInclude(set => set.PlanExercise)
                        .ThenInclude(pe => pe.Exercise)
            .FirstOrDefaultAsync(s => s.Id == id && s.TraineeId == traineeId);

        if (session == null) return null;

        if (session.PlanDay.CoachingPlanId != session.CoachingPlanId || session.CoachingPlan.TraineeId != traineeId)
        {
            throw new KeyNotFoundException("Workout session not found.");
        }

        if (session.Status != SessionStatus.InProgress)
        {
            throw new InvalidOperationException("Only InProgress sessions can be completed.");
        }

        session.Status = SessionStatus.Completed;
        session.CompletedAtUtc = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return new WorkoutSessionResponseDto
        {
            Id = session.Id,
            CoachingPlanId = session.CoachingPlanId,
            PlanDayId = session.PlanDayId,
            PlanDayName = session.PlanDay?.Name ?? string.Empty,
            TraineeId = session.TraineeId,
            StartedAtUtc = session.StartedAtUtc,
            CompletedAtUtc = session.CompletedAtUtc,
            Status = session.Status,
            Performances = session.ExercisePerformances
                .Where(ep => ep.PlanExerciseSet.PlanExercise.PlanDayId == session.PlanDayId)
                .Select(ep => new ExercisePerformanceResponseDto
            {
                Id = ep.Id,
                WorkoutSessionId = ep.WorkoutSessionId,
                PlanExerciseSetId = ep.PlanExerciseSetId,
                PlanExerciseId = ep.PlanExerciseSet.PlanExerciseId,
                ExerciseName = ep.PlanExerciseSet.PlanExercise.Exercise.Name,
                SetNumber = ep.PlanExerciseSet.SetNumber,
                ActualReps = ep.ActualReps,
                ActualWeightKg = ep.ActualWeightKg
            }).ToList()
        };
    }

    public async Task<ExercisePerformanceResponseDto> RecordPerformanceAsync(int sessionId, RecordExercisePerformanceDto dto, int traineeId)
    {
        var session = await _context.WorkoutSessions
    .Include(s => s.PlanDay)
        .ThenInclude(day => day.PlanExercises)
            .ThenInclude(planExercise => planExercise.Exercise)
    .Include(s => s.PlanDay)
        .ThenInclude(day => day.PlanExercises)
            .ThenInclude(planExercise => planExercise.Sets)
    .Include(s => s.CoachingPlan)
    .FirstOrDefaultAsync(s =>
        s.Id == sessionId &&
        s.TraineeId == traineeId);

        if (session == null)
        {
            throw new KeyNotFoundException("Workout session not found.");
        }

        if (session.Status != SessionStatus.InProgress)
        {
            throw new InvalidOperationException("Cannot record performance for a completed session.");
        }

        if (session.PlanDay.CoachingPlanId != session.CoachingPlanId || session.CoachingPlan.TraineeId != traineeId)
        {
            throw new KeyNotFoundException("Workout session not found.");
        }

        // Cross-entity integrity: The prescribed set must belong to the session's workout day.
        var prescribedSet = session.PlanDay.PlanExercises
            .Where(exercise => exercise.PlanDayId == session.PlanDayId)
            .SelectMany(pe => pe.Sets)
            .FirstOrDefault(set => set.Id == dto.PlanExerciseSetId);
        if (prescribedSet == null)
        {
            throw new InvalidOperationException("The prescribed set does not belong to the workout day for this session.");
        }

        // Each prescribed set can be recorded only once per session.
        var setExists = await _context.ExercisePerformances
            .AnyAsync(ep => ep.WorkoutSessionId == sessionId && ep.PlanExerciseSetId == dto.PlanExerciseSetId);
        if (setExists)
        {
            throw new InvalidOperationException("This prescribed set has already been recorded in this session.");
        }

        var performance = new ExercisePerformance
        {
            WorkoutSessionId = sessionId,
            PlanExerciseSetId = dto.PlanExerciseSetId,
            ActualReps = dto.ActualReps,
            ActualWeightKg = dto.ActualWeightKg
        };

        _context.ExercisePerformances.Add(performance);
        await _context.SaveChangesAsync();

        return new ExercisePerformanceResponseDto
        {
            Id = performance.Id,
            WorkoutSessionId = performance.WorkoutSessionId,
            PlanExerciseSetId = performance.PlanExerciseSetId,
            PlanExerciseId = prescribedSet.PlanExerciseId,
            ExerciseName = prescribedSet.PlanExercise.Exercise?.Name ?? string.Empty,
            SetNumber = prescribedSet.SetNumber,
            ActualReps = performance.ActualReps,
            ActualWeightKg = performance.ActualWeightKg
        };
    }

    public async Task<ExercisePerformanceResponseDto?> UpdatePerformanceAsync(int sessionId, int performanceId, UpdateExercisePerformanceDto dto, int traineeId)
    {
        var session = await _context.WorkoutSessions
            .Include(s => s.PlanDay)
            .Include(s => s.CoachingPlan)
            .FirstOrDefaultAsync(s => s.Id == sessionId && s.TraineeId == traineeId);

        if (session == null)
        {
            throw new KeyNotFoundException("Workout session not found.");
        }

        if (session.Status != SessionStatus.InProgress)
        {
            throw new InvalidOperationException("Cannot update performance in a completed session.");
        }

        if (session.PlanDay.CoachingPlanId != session.CoachingPlanId || session.CoachingPlan.TraineeId != traineeId)
        {
            throw new KeyNotFoundException("Workout session not found.");
        }

        var performance = await _context.ExercisePerformances
            .Include(ep => ep.PlanExerciseSet)
                .ThenInclude(set => set.PlanExercise)
                    .ThenInclude(pe => pe.Exercise)
            .FirstOrDefaultAsync(ep => ep.Id == performanceId && ep.WorkoutSessionId == sessionId);

        if (performance == null || performance.PlanExerciseSet.PlanExercise.PlanDayId != session.PlanDayId) return null;

        performance.ActualReps = dto.ActualReps;
        performance.ActualWeightKg = dto.ActualWeightKg;

        await _context.SaveChangesAsync();

        return new ExercisePerformanceResponseDto
        {
            Id = performance.Id,
            WorkoutSessionId = performance.WorkoutSessionId,
            PlanExerciseSetId = performance.PlanExerciseSetId,
            PlanExerciseId = performance.PlanExerciseSet.PlanExerciseId,
            ExerciseName = performance.PlanExerciseSet.PlanExercise.Exercise.Name,
            SetNumber = performance.PlanExerciseSet.SetNumber,
            ActualReps = performance.ActualReps,
            ActualWeightKg = performance.ActualWeightKg
        };
    }

    public async Task<IEnumerable<ExercisePerformanceResponseDto>> GetSessionPerformancesAsync(int sessionId, int userId, string role)
    {
        var hasAccess = await _context.WorkoutSessions.AnyAsync(s => s.Id == sessionId
            && s.PlanDay.CoachingPlanId == s.CoachingPlanId
            && s.CoachingPlan.TraineeId == s.TraineeId
            && ((role == "Trainee" && s.TraineeId == userId) || (role == "Coach" && s.CoachingPlan.CoachId == userId)));
        if (!hasAccess) return Enumerable.Empty<ExercisePerformanceResponseDto>();

        return await _context.ExercisePerformances
            .AsNoTracking()
            .Include(ep => ep.PlanExerciseSet)
                .ThenInclude(set => set.PlanExercise)
                    .ThenInclude(pe => pe.Exercise)
            .Where(ep => ep.WorkoutSessionId == sessionId)
            .Where(ep => ep.PlanExerciseSet.PlanExercise.PlanDayId == ep.WorkoutSession.PlanDayId)
            .Where(ep => ep.WorkoutSession.PlanDay.CoachingPlanId == ep.WorkoutSession.CoachingPlanId
                && ep.WorkoutSession.CoachingPlan.TraineeId == ep.WorkoutSession.TraineeId)
            .OrderBy(ep => ep.PlanExerciseSet.PlanExerciseId)
            .ThenBy(ep => ep.PlanExerciseSet.SetNumber)
            .Select(ep => new ExercisePerformanceResponseDto
            {
                Id = ep.Id,
                WorkoutSessionId = ep.WorkoutSessionId,
                PlanExerciseSetId = ep.PlanExerciseSetId,
                PlanExerciseId = ep.PlanExerciseSet.PlanExerciseId,
                ExerciseName = ep.PlanExerciseSet.PlanExercise.Exercise.Name,
                SetNumber = ep.PlanExerciseSet.SetNumber,
                ActualReps = ep.ActualReps,
                ActualWeightKg = ep.ActualWeightKg
            })
            .ToListAsync();
    }
}
