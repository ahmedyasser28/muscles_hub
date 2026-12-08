using Muscles_Hub.DTOs.Progress;
using Muscles_Hub.Models;

namespace Muscles_Hub.Services;

public sealed record CompletedSetObservation(
    int WorkoutSessionId,
    DateTime CompletedAtUtc,
    int PerformanceRecordCount,
    int? ActualReps,
    decimal? ActualWeightKg);

public static class PlanOverloadRecommendationCalculator
{
    public const int RequiredConsecutiveSuccessfulSessions = 3;

    public static SetOverloadRecommendationDto Calculate(
        PlanExerciseSet prescribedSet,
        string exerciseName,
        IReadOnlyList<CompletedSetObservation> mostRecentSessionsFirst)
    {
        var history = mostRecentSessionsFirst
            .OrderByDescending(observation => observation.CompletedAtUtc)
            .ThenByDescending(observation => observation.WorkoutSessionId)
            .Take(RequiredConsecutiveSuccessfulSessions)
            .Select(observation => CreateTrendPoint(prescribedSet, observation))
            .ToList();

        var successfulStreak = 0;
        foreach (var point in history)
        {
            if (point.Outcome != "MetTarget") break;
            successfulStreak++;
        }

        var recommendationStatus = prescribedSet.TargetWeightKg <= 0m
            ? "NoPositiveLoadTarget"
            : history.Count < RequiredConsecutiveSuccessfulSessions
                ? "InsufficientHistory"
                : successfulStreak == RequiredConsecutiveSuccessfulSessions
                    ? "CoachReviewRecommended"
                    : "ContinueTracking";

        var message = recommendationStatus switch
        {
            "CoachReviewRecommended" => "The trainee met this set's rep and load targets in three consecutive completed sessions. A coach may review a load increase; no prescription was changed.",
            "NoPositiveLoadTarget" => "This set has no positive external-load target, so a load-increase recommendation does not apply.",
            "InsufficientHistory" => "More completed-session history is needed before recommending a load review.",
            _ => "The latest completed sessions do not show three consecutive successful results. Continue tracking this set."
        };

        return new SetOverloadRecommendationDto
        {
            PlanExerciseSetId = prescribedSet.Id,
            PlanExerciseId = prescribedSet.PlanExerciseId,
            ExerciseName = exerciseName,
            SetNumber = prescribedSet.SetNumber,
            TargetMinReps = prescribedSet.TargetMinReps,
            TargetMaxReps = prescribedSet.TargetMaxReps,
            TargetWeightKg = prescribedSet.TargetWeightKg,
            ConsecutiveSuccessfulSessions = successfulStreak,
            RecommendationStatus = recommendationStatus,
            Message = message,
            RecentHistory = history
                .OrderBy(point => point.CompletedAtUtc)
                .ThenBy(point => point.WorkoutSessionId)
                .ToList()
        };
    }

    private static SetPerformanceTrendPointDto CreateTrendPoint(
        PlanExerciseSet prescribedSet,
        CompletedSetObservation observation)
    {
        string outcome;
        if (observation.PerformanceRecordCount > 1)
        {
            outcome = "DuplicateData";
        }
        else if (observation.PerformanceRecordCount == 0)
        {
            outcome = "NotRecorded";
        }
        else if (!observation.ActualReps.HasValue
            || !observation.ActualWeightKg.HasValue
            || observation.ActualReps.Value < 0
            || observation.ActualWeightKg.Value < 0m)
        {
            outcome = "InvalidData";
        }
        else if (observation.ActualReps.Value < prescribedSet.TargetMinReps)
        {
            outcome = "BelowRepRange";
        }
        else if (observation.ActualReps.Value > prescribedSet.TargetMaxReps)
        {
            outcome = "AboveRepRange";
        }
        else if (observation.ActualWeightKg.Value < prescribedSet.TargetWeightKg)
        {
            outcome = "BelowTargetWeight";
        }
        else
        {
            outcome = "MetTarget";
        }

        return new SetPerformanceTrendPointDto
        {
            WorkoutSessionId = observation.WorkoutSessionId,
            CompletedAtUtc = observation.CompletedAtUtc,
            ActualReps = observation.ActualReps,
            ActualWeightKg = observation.ActualWeightKg,
            Outcome = outcome
        };
    }
}
