using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Sessions;

public class SessionReportDto : SessionReportMetricsDto
{
    public int SessionId { get; set; }
    public int CoachingPlanId { get; set; }
    public int PlanDayId { get; set; }
    public string PlanDayName { get; set; } = string.Empty;
    public SessionStatus Status { get; set; }
    public string ReportStatus { get; set; } = string.Empty;
    public DateTime StartedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public int UnmatchedOrDuplicatePerformanceRecordsCount { get; set; }
    public List<SessionExerciseReportDto> Exercises { get; set; } = new();
}

public class SessionReportMetricsDto
{
    public int PrescribedSetsCount { get; set; }
    public int RecordedSetsCount { get; set; }
    public int MissingSetsCount { get; set; }
    public int InvalidPerformanceRecordsCount { get; set; }
    public decimal SetCompletionPercentage { get; set; }
    public int SetsWithinRepTargetCount { get; set; }
    public decimal RepTargetCompliancePercentage { get; set; }
    public decimal? RepAttainmentPercentage { get; set; }
    public string RepAttainmentBasis { get; set; } = "Sum of actual reps divided by sum of TargetMinReps for valid recorded sets.";
    public int LoadComparedSetsCount { get; set; }
    public decimal? LoadAttainmentPercentage { get; set; }
    public string LoadAttainmentBasis { get; set; } = "Sum of actual weight divided by sum of target weight for valid recorded sets with positive target weight.";
    public decimal TargetVolumeMinKgReps { get; set; }
    public decimal TargetVolumeMaxKgReps { get; set; }
    public decimal ActualVolumeKgReps { get; set; }
    public string VolumeComparisonBasis { get; set; } = "Target volume includes all prescribed sets; actual volume includes valid recorded sets only. Check missing and invalid counts when interpreting partial sessions.";
}

public class SessionExerciseReportDto : SessionReportMetricsDto
{
    public int PlanExerciseId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public List<SessionSetReportDto> Sets { get; set; } = new();
}

public class SessionSetReportDto
{
    public int PlanExerciseSetId { get; set; }
    public int SetNumber { get; set; }
    public int TargetMinReps { get; set; }
    public int TargetMaxReps { get; set; }
    public decimal TargetWeightKg { get; set; }
    public int? RepComparisonTargetReps { get; set; }
    public int? ActualReps { get; set; }
    public decimal? ActualWeightKg { get; set; }
    public bool? IsPerformanceDataValid { get; set; }
    public string PerformanceRecordStatus { get; set; } = "Missing";
    public int? RepVariance { get; set; }
    public string? RepRangeResult { get; set; }
    public bool? RepsWithinTarget { get; set; }
    public decimal? WeightDifferenceKg { get; set; }
    public decimal? ActualVolumeKgReps { get; set; }
}
