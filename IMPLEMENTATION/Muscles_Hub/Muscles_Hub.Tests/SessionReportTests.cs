using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;

namespace Muscles_Hub.Tests;

public class SessionReportTests
{
    [Fact]
    public async Task InProgressReport_UsesAllPrescribedSetsForTargetVolume_AndCountsOnlyRecordedSetsForActualMetrics()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.InProgress, new ExercisePerformance
        {
            ActualReps = 10,
            ActualWeightKg = 20m
        });

        var report = await fixture.GetReportAsync(2, "Trainee");

        Assert.Equal("Provisional", report.ReportStatus);
        Assert.Equal(2, report.PrescribedSetsCount);
        Assert.Equal(1, report.RecordedSetsCount);
        Assert.Equal(1, report.MissingSetsCount);
        Assert.Equal(310m, report.TargetVolumeMinKgReps);
        Assert.Equal(490m, report.TargetVolumeMaxKgReps);
        Assert.Equal(200m, report.ActualVolumeKgReps);
        Assert.Equal(50m, report.SetCompletionPercentage);
        Assert.Equal(100m, report.RepTargetCompliancePercentage);
        Assert.Equal(125m, report.RepAttainmentPercentage);
        Assert.Equal(100m, report.LoadAttainmentPercentage);
    }

    [Fact]
    public async Task CompletedReport_IsLabeledCompleted()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.Completed, new ExercisePerformance
        {
            ActualReps = 8,
            ActualWeightKg = 20m
        });

        var report = await fixture.GetReportAsync(2, "Trainee");

        Assert.Equal("Completed", report.ReportStatus);
        Assert.Equal(SessionStatus.Completed, report.Status);
    }

    [Fact]
    public async Task NegativePerformanceData_IsReportedSeparatelyAndExcludedFromMetrics()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.InProgress, new ExercisePerformance
        {
            ActualReps = -1,
            ActualWeightKg = 20m
        });

        var report = await fixture.GetReportAsync(2, "Trainee");

        Assert.Equal(1, report.InvalidPerformanceRecordsCount);
        Assert.Equal(1, report.MissingSetsCount);
        Assert.Equal(0, report.RecordedSetsCount);
        Assert.Null(report.RepAttainmentPercentage);
        Assert.Null(report.LoadAttainmentPercentage);
        Assert.Equal("InvalidData", report.Exercises.Single().Sets[0].PerformanceRecordStatus);
    }

    [Fact]
    public async Task Report_IsHiddenFromTraineeWhoDoesNotOwnSession()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.Completed);

        var report = await fixture.Service.GetSessionReportAsync(fixture.SessionId, 999, "Trainee");

        Assert.Null(report);
    }

    [Fact]
    public async Task ExercisePerformance_HasUniqueSessionAndPrescribedSetIndex()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.InProgress);

        var index = fixture.Context.Model
            .FindEntityType(typeof(ExercisePerformance))!
            .GetIndexes()
            .Single(candidate => candidate.Properties.Select(property => property.Name)
                .SequenceEqual(new[] { nameof(ExercisePerformance.WorkoutSessionId), nameof(ExercisePerformance.PlanExerciseSetId) }));

        Assert.True(index.IsUnique);
    }
}

internal sealed class ReportFixture : IAsyncDisposable
{
    public ApplicationDbContext Context { get; }
    public WorkoutSessionService Service { get; }
    public int SessionId { get; private set; }
    public int FirstSetId { get; private set; }
    public int CoachingPlanId { get; private set; }
    public int PlanDayId { get; private set; }

    private ReportFixture(ApplicationDbContext context)
    {
        Context = context;
        Service = new WorkoutSessionService(context);
    }

    public static async Task<ReportFixture> CreateAsync()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var context = new ApplicationDbContext(options);
        await context.Database.EnsureCreatedAsync();
        return new ReportFixture(context);
    }

    public async Task SeedAsync(SessionStatus status, params ExercisePerformance[] performances)
    {
        Context.Users.AddRange(
            new ApplicationUser { Id = 1, UserName = "coach", FullName = "Coach" },
            new ApplicationUser { Id = 2, UserName = "trainee", FullName = "Trainee" });
        await Context.SaveChangesAsync();

        var plan = new CoachingPlan
        {
            Name = "Plan",
            CoachId = 1,
            TraineeId = 2,
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-20)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(10)),
            Status = PlanStatus.Active
        };
        Context.CoachingPlans.Add(plan);
        await Context.SaveChangesAsync();
        CoachingPlanId = plan.Id;

        var day = new PlanDay { CoachingPlanId = plan.Id, Name = "Day A", Order = 1, SessionsPerWeek = 2 };
        var exercise = new Exercise { CreatedByCoachId = 1, Name = "Squat" };
        Context.PlanDays.Add(day);
        Context.Exercises.Add(exercise);
        await Context.SaveChangesAsync();
        PlanDayId = day.Id;

        var planExercise = new PlanExercise { PlanDayId = day.Id, ExerciseId = exercise.Id, Order = 1 };
        Context.PlanExercises.Add(planExercise);
        await Context.SaveChangesAsync();

        var firstSet = new PlanExerciseSet
        {
            PlanExerciseId = planExercise.Id,
            SetNumber = 1,
            TargetMinReps = 8,
            TargetMaxReps = 12,
            TargetWeightKg = 20m
        };
        var secondSet = new PlanExerciseSet
        {
            PlanExerciseId = planExercise.Id,
            SetNumber = 2,
            TargetMinReps = 6,
            TargetMaxReps = 10,
            TargetWeightKg = 25m
        };
        Context.PlanExerciseSets.AddRange(firstSet, secondSet);
        await Context.SaveChangesAsync();
        FirstSetId = firstSet.Id;

        var session = new WorkoutSession
        {
            CoachingPlanId = plan.Id,
            PlanDayId = day.Id,
            TraineeId = 2,
            Status = status,
            StartedAtUtc = DateTime.UtcNow,
            CompletedAtUtc = status == SessionStatus.Completed ? DateTime.UtcNow : null
        };
        Context.WorkoutSessions.Add(session);
        await Context.SaveChangesAsync();
        SessionId = session.Id;

        foreach (var performance in performances)
        {
            performance.WorkoutSessionId = session.Id;
            if (performance.PlanExerciseSetId <= 0)
            {
                performance.PlanExerciseSetId = FirstSetId;
            }
            Context.ExercisePerformances.Add(performance);
        }
        await Context.SaveChangesAsync();
    }

    public async Task AddCompletedSessionAsync(DateTime completedAtUtc, int actualReps, decimal actualWeightKg)
    {
        var session = new WorkoutSession
        {
            CoachingPlanId = CoachingPlanId,
            PlanDayId = PlanDayId,
            TraineeId = 2,
            Status = SessionStatus.Completed,
            StartedAtUtc = completedAtUtc.AddMinutes(-45),
            CompletedAtUtc = completedAtUtc
        };
        Context.WorkoutSessions.Add(session);
        await Context.SaveChangesAsync();

        Context.ExercisePerformances.Add(new ExercisePerformance
        {
            WorkoutSessionId = session.Id,
            PlanExerciseSetId = FirstSetId,
            ActualReps = actualReps,
            ActualWeightKg = actualWeightKg
        });
        await Context.SaveChangesAsync();
    }

    public async Task<Muscles_Hub.DTOs.Sessions.SessionReportDto> GetReportAsync(int userId, string role) =>
        (await Service.GetSessionReportAsync(SessionId, userId, role))!;

    public async ValueTask DisposeAsync()
    {
        await Context.DisposeAsync();
    }
}
