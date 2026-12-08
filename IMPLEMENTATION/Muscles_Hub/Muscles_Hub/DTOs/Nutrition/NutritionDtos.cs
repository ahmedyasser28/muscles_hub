using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Nutrition;

public sealed class UpdateTraineeProfileDto
{
    [Required] public DateOnly DateOfBirth { get; set; }
    [Range(typeof(decimal), "1", "999.99")] public decimal HeightCm { get; set; }
    [StringLength(30)] public string? SexCategory { get; set; }
    [StringLength(100)] public string? TimeZoneId { get; set; }
}

public sealed class UpdateCoachProfileDto
{
    [StringLength(120)] public string? ProfessionalTitle { get; set; }
    [StringLength(2000)] public string? Bio { get; set; }
    [StringLength(2000)] public string? Qualifications { get; set; }
    [StringLength(1000)] public string? Specialties { get; set; }
}

public sealed class InBodyAssessmentRequestDto
{
    [Range(typeof(decimal), "0.01", "99999.99")] public decimal WeightKg { get; set; }
    [Range(typeof(decimal), "0", "100")] public decimal? BodyFatPercentage { get; set; }
    [Range(typeof(decimal), "0", "99999.99")] public decimal? FatMassKg { get; set; }
    [Range(typeof(decimal), "0", "99999.99")] public decimal? SkeletalMuscleMassKg { get; set; }
    [Range(typeof(decimal), "0", "999.99")] public decimal? Bmi { get; set; }
    [Range(typeof(decimal), "0", "9999.99")] public decimal? VisceralFatScore { get; set; }
    [Range(typeof(decimal), "0", "99999.99")] public decimal? TotalBodyWaterKg { get; set; }
    [Range(typeof(decimal), "0", "999999.99")] public decimal? DeviceReportedBmrKcal { get; set; }
    public DateTime MeasuredAtUtc { get; set; }
}

public sealed class CalculateNutritionDto
{
    public int InBodyAssessmentId { get; set; }
    public decimal ActivityFactor { get; set; }
    [Range(typeof(decimal), "-30", "30")]
    public decimal GoalAdjustmentPercent { get; set; }
    [Range(typeof(decimal), "1", "3")]
    public decimal ProteinFactorGPerKg { get; set; }
    [Range(typeof(decimal), "0.3", "2.0")]
    public decimal FatFactorGPerKg { get; set; }
    public bool ProceedWithStaleAssessment { get; set; }
}

public sealed class CreateNutritionPlanDto
{
    public int? NutritionCalculationId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    [Range(typeof(decimal), "1", "100000")] public decimal? TargetCalories { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? ProteinGrams { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? FatGrams { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? CarbohydrateGrams { get; set; }
    public int? ReplacesNutritionPlanId { get; set; }
}

public sealed class UpdateNutritionPlanDto
{
    public DateOnly? StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    [Range(typeof(decimal), "1", "100000")] public decimal? TargetCalories { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? ProteinGrams { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? FatGrams { get; set; }
    [Range(typeof(decimal), "0", "1000")] public decimal? CarbohydrateGrams { get; set; }
}

public sealed class CreateMealDto
{
    [Required, StringLength(120)] public string Name { get; set; } = string.Empty;
    [StringLength(60)] public string? TimeLabel { get; set; }
    [StringLength(1000)] public string? Notes { get; set; }
    [Range(0, int.MaxValue)] public int SortOrder { get; set; }
}

public sealed class MealFoodDto
{
    [Required, StringLength(200)] public string FoodName { get; set; } = string.Empty;
    [Range(typeof(decimal), "0.001", "100000")] public decimal Quantity { get; set; }
    [Required, StringLength(40)] public string Unit { get; set; } = string.Empty;
    [Range(typeof(decimal), "0", "1000000")] public decimal Calories { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal ProteinGrams { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal CarbohydrateGrams { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal FatGrams { get; set; }
}

public sealed class FoodIntakeMealDto
{
    public int? PlannedMealId { get; set; }
    [Required, StringLength(120)] public string MealNameSnapshot { get; set; } = string.Empty;
    public DateTime ConsumedAtUtc { get; set; }
    [StringLength(1000)] public string? Notes { get; set; }
}

public sealed class FoodIntakeLogDto
{
    [Required, StringLength(200)] public string FoodNameSnapshot { get; set; } = string.Empty;
    [Range(typeof(decimal), "0.001", "100000")] public decimal Quantity { get; set; }
    [Required, StringLength(40)] public string Unit { get; set; } = string.Empty;
    [Range(typeof(decimal), "0", "1000000")] public decimal? Calories { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal ProteinGrams { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal CarbohydrateGrams { get; set; }
    [Range(typeof(decimal), "0", "100000")] public decimal FatGrams { get; set; }
}

public sealed record CalculationResultDto(int Id, int TraineeId, int? InBodyAssessmentId, DateTime? InBodyAssessmentMeasuredAtUtc,
    bool StaleAssessmentOverride, decimal WeightKg,
    decimal DeviceReportedBmrKcal, decimal ActivityFactor, decimal GoalAdjustmentPercent, decimal ProteinFactorGPerKg,
    decimal FatFactorGPerKg, decimal TdeeKcal, decimal TargetCalories, decimal ProteinGrams, decimal FatGrams,
    decimal CarbohydrateGrams, string MethodVersion, DateTime CalculatedAtUtc, bool IsConfirmed,
    string? Warning);

public sealed record TraineeProfileResponseDto(int Id, int TraineeId, DateOnly DateOfBirth, decimal HeightCm,
    string? SexCategory, string TimeZoneId, DateTime CreatedAtUtc, DateTime UpdatedAtUtc);
public sealed record CoachProfileResponseDto(int Id, int CoachId, string? ProfessionalTitle, string? Bio,
    string? Qualifications, string? Specialties, DateTime CreatedAtUtc, DateTime UpdatedAtUtc);
public sealed record InBodyAssessmentResponseDto(int Id, int TraineeId, int? RecordedByCoachId, decimal WeightKg,
    decimal? BodyFatPercentage, decimal? FatMassKg, decimal? SkeletalMuscleMassKg, decimal? Bmi,
    decimal? VisceralFatScore, decimal? TotalBodyWaterKg, decimal? DeviceReportedBmrKcal,
    DateTime MeasuredAtUtc, DateTime CreatedAtUtc, DateTime UpdatedAtUtc);
public sealed record NutritionPlanResponseDto(int Id, int TraineeId, int? CoachId, int? NutritionCalculationId,
    int? ReplacesNutritionPlanId, DateOnly StartDate, DateOnly? EndDate, string Status, decimal TargetCalories,
    decimal ProteinGrams, decimal FatGrams, decimal CarbohydrateGrams, bool IsCurrentlyValid, DateTime CreatedAtUtc,
    DateTime UpdatedAtUtc);
public sealed record MealResponseDto(int Id, int NutritionPlanId, string Name, string? TimeLabel,
    string? Notes, int SortOrder, IReadOnlyList<MealFoodResponseDto> Foods);
public sealed record MealFoodResponseDto(int Id, string FoodName, decimal Quantity, string Unit, decimal Calories,
    decimal ProteinGrams, decimal CarbohydrateGrams, decimal FatGrams);
public sealed record FoodIntakeMealResponseDto(int Id, int TraineeId, int? PlannedMealId, string MealNameSnapshot,
    DateTime ConsumedAtUtc, string? Notes, IReadOnlyList<FoodIntakeLogResponseDto> Foods);
public sealed record FoodIntakeLogResponseDto(int Id, int FoodIntakeMealId, string FoodNameSnapshot,
    decimal Quantity, string Unit, decimal? Calories, decimal ProteinGrams, decimal CarbohydrateGrams, decimal FatGrams);
