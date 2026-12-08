namespace Muscles_Hub.Models;

public class InBodyAssessment
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    public int? RecordedByCoachId { get; set; }
    public ApplicationUser? RecordedByCoach { get; set; }
    public decimal WeightKg { get; set; }
    public decimal? BodyFatPercentage { get; set; }
    public decimal? FatMassKg { get; set; }
    public decimal? SkeletalMuscleMassKg { get; set; }
    public decimal? Bmi { get; set; }
    public decimal? VisceralFatScore { get; set; }
    public decimal? TotalBodyWaterKg { get; set; }
    public decimal? DeviceReportedBmrKcal { get; set; }
    public DateTime MeasuredAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
