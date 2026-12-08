namespace Muscles_Hub.Models;

public class NutritionCalculation
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    public int? CoachId { get; set; }
    public ApplicationUser? Coach { get; set; }
    public int? InBodyAssessmentId { get; set; }
    public InBodyAssessment? InBodyAssessment { get; set; }
    public DateTime? InBodyAssessmentMeasuredAtUtc { get; set; }
    public bool StaleAssessmentOverride { get; set; }
    public decimal WeightKg { get; set; }
    public decimal DeviceReportedBmrKcal { get; set; }
    public decimal ActivityFactor { get; set; }
    public decimal GoalAdjustmentPercent { get; set; }
    public decimal ProteinFactorGPerKg { get; set; }
    public decimal FatFactorGPerKg { get; set; }
    public decimal TdeeKcal { get; set; }
    public decimal TargetCalories { get; set; }
    public decimal ProteinGrams { get; set; }
    public decimal FatGrams { get; set; }
    public decimal CarbohydrateGrams { get; set; }
    public string MethodVersion { get; set; } = "DeviceBmr-TDEE-Macro-v1";
    public DateTime CalculatedAtUtc { get; set; } = DateTime.UtcNow;
    public bool IsConfirmed { get; set; }
    public int? ConfirmedByCoachId { get; set; }
    public ApplicationUser? ConfirmedByCoach { get; set; }
    public DateTime? ConfirmedAtUtc { get; set; }
}
