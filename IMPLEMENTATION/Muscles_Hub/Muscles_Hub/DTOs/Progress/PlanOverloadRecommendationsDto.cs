namespace Muscles_Hub.DTOs.Progress;

public class PlanOverloadRecommendationsDto
{
    public int CoachingPlanId { get; set; }
    public string PlanName { get; set; } = string.Empty;
    public bool IsAvailable { get; set; }
    public string Message { get; set; } = string.Empty;
    public int RequiredConsecutiveSuccessfulSessions { get; set; }
    public List<SetOverloadRecommendationDto> Recommendations { get; set; } = new();
}

public class SetOverloadRecommendationDto
{
    public int PlanExerciseSetId { get; set; }
    public int PlanExerciseId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public int SetNumber { get; set; }
    public int TargetMinReps { get; set; }
    public int TargetMaxReps { get; set; }
    public decimal TargetWeightKg { get; set; }
    public int ConsecutiveSuccessfulSessions { get; set; }
    public string RecommendationStatus { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public List<SetPerformanceTrendPointDto> RecentHistory { get; set; } = new();
}

public class SetPerformanceTrendPointDto
{
    public int WorkoutSessionId { get; set; }
    public DateTime CompletedAtUtc { get; set; }
    public int? ActualReps { get; set; }
    public decimal? ActualWeightKg { get; set; }
    public string Outcome { get; set; } = string.Empty;
}
