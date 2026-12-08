using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;

namespace Muscles_Hub.Tests;

public class PlanOverloadRecommendationTests
{
    public static TheoryData<int, int?, decimal?, string> UnsuccessfulObservations => new()
    {
        { 0, null, null, "NotRecorded" },
        { 1, -1, 20m, "InvalidData" },
        { 1, 10, 19m, "BelowTargetWeight" },
        { 1, 13, 22m, "AboveRepRange" }
    };

    private static readonly PlanExerciseSet Target = new()
    {
        Id = 8,
        PlanExerciseId = 4,
        SetNumber = 1,
        TargetMinReps = 8,
        TargetMaxReps = 12,
        TargetWeightKg = 20m
    };

    [Fact]
    public void RecommendsCoachReviewOnlyAfterThreeConsecutiveCompletedSuccesses()
    {
        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            Target,
            "Squat",
            new[]
            {
                Observation(3, 10, 20m),
                Observation(2, 9, 20m),
                Observation(1, 8, 22m)
            });

        Assert.Equal("CoachReviewRecommended", recommendation.RecommendationStatus);
        Assert.Equal(3, recommendation.ConsecutiveSuccessfulSessions);
        Assert.Equal(new[] { 1, 2, 3 }, recommendation.RecentHistory.Select(point => point.WorkoutSessionId));
        Assert.Contains("no prescription was changed", recommendation.Message);
    }

    [Fact]
    public void OneSuccessfulSessionIsNotEnough()
    {
        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            Target,
            "Squat",
            new[] { Observation(1, 10, 20m) });

        Assert.Equal("InsufficientHistory", recommendation.RecommendationStatus);
        Assert.Equal(1, recommendation.ConsecutiveSuccessfulSessions);
    }

    [Fact]
    public void DoesNotRecommendLoadIncreaseWhenTargetWeightIsZero()
    {
        var bodyweightTarget = new PlanExerciseSet
        {
            Id = 9,
            PlanExerciseId = 4,
            SetNumber = 1,
            TargetMinReps = 8,
            TargetMaxReps = 12,
            TargetWeightKg = 0m
        };

        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            bodyweightTarget,
            "Push-up",
            new[] { Observation(3, 10, 0m), Observation(2, 9, 0m), Observation(1, 8, 0m) });

        Assert.Equal("NoPositiveLoadTarget", recommendation.RecommendationStatus);
    }

    [Fact]
    public void FailedMostRecentSessionBreaksTheSuccessStreak()
    {
        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            Target,
            "Squat",
            new[]
            {
                Observation(3, 7, 20m),
                Observation(2, 10, 20m),
                Observation(1, 10, 22m)
            });

        Assert.Equal("ContinueTracking", recommendation.RecommendationStatus);
        Assert.Equal(0, recommendation.ConsecutiveSuccessfulSessions);
    }

    [Theory]
    [MemberData(nameof(UnsuccessfulObservations))]
    public void MissingInvalidOrBelowTargetDataCannotTriggerRecommendation(
        int recordCount,
        int? reps,
        decimal? weight,
        string expectedOutcome)
    {
        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            Target,
            "Squat",
            new[]
            {
                new CompletedSetObservation(3, DateTime.UtcNow.AddDays(3), recordCount, reps, weight),
                Observation(2, 10, 22m),
                Observation(1, 10, 22m)
            });

        Assert.NotEqual("CoachReviewRecommended", recommendation.RecommendationStatus);
        Assert.Equal(expectedOutcome, recommendation.RecentHistory[^1].Outcome);
    }

    [Fact]
    public void DuplicatePerformanceRowsAreNotTreatedAsSuccess()
    {
        var recommendation = PlanOverloadRecommendationCalculator.Calculate(
            Target,
            "Squat",
            new[]
            {
                new CompletedSetObservation(3, DateTime.UtcNow.AddDays(3), 2, 10, 22m),
                Observation(2, 10, 22m),
                Observation(1, 10, 22m)
            });

        Assert.NotEqual("CoachReviewRecommended", recommendation.RecommendationStatus);
        Assert.Equal("DuplicateData", recommendation.RecentHistory[^1].Outcome);
    }

    [Fact]
    public async Task PlanRecommendationsUseThreeLatestCompletedSessionsAndDoNotEditPrescription()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.InProgress);
        await fixture.AddCompletedSessionAsync(DateTime.UtcNow.AddDays(-2), 8, 20m);
        await fixture.AddCompletedSessionAsync(DateTime.UtcNow.AddDays(-1), 10, 22m);
        await fixture.AddCompletedSessionAsync(DateTime.UtcNow, 12, 22m);

        var recommendations = await new ProgressService(fixture.Context)
            .GetPlanOverloadRecommendationsAsync(fixture.CoachingPlanId, 2, "Trainee");

        Assert.NotNull(recommendations);
        var setRecommendation = recommendations.Recommendations.Single(item => item.SetNumber == 1);
        Assert.Equal("CoachReviewRecommended", setRecommendation.RecommendationStatus);
        Assert.Equal(3, setRecommendation.ConsecutiveSuccessfulSessions);
        Assert.Equal(20m, setRecommendation.TargetWeightKg);
        Assert.Equal(3, setRecommendation.RecentHistory.Count);
        Assert.Equal(20m, (await fixture.Context.PlanExerciseSets.FindAsync(fixture.FirstSetId))!.TargetWeightKg);
    }

    [Fact]
    public async Task PlanRecommendationsIgnoreInProgressSessions()
    {
        await using var fixture = await ReportFixture.CreateAsync();
        await fixture.SeedAsync(SessionStatus.InProgress, new ExercisePerformance
        {
            ActualReps = 12,
            ActualWeightKg = 22m
        });

        var recommendations = await new ProgressService(fixture.Context)
            .GetPlanOverloadRecommendationsAsync(fixture.CoachingPlanId, 2, "Trainee");

        Assert.NotNull(recommendations);
        var setRecommendation = recommendations.Recommendations.Single(item => item.SetNumber == 1);
        Assert.Equal("InsufficientHistory", setRecommendation.RecommendationStatus);
        Assert.Empty(setRecommendation.RecentHistory);
    }

    private static CompletedSetObservation Observation(int sessionId, int reps, decimal weight) =>
        new(sessionId, DateTime.UtcNow.AddDays(sessionId), 1, reps, weight);
}
