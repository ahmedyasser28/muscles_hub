using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class NutritionPlan
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    public int? CoachId { get; set; }
    public ApplicationUser? Coach { get; set; }
    public int? NutritionCalculationId { get; set; }
    public NutritionCalculation? NutritionCalculation { get; set; }
    public int? ReplacesNutritionPlanId { get; set; }
    public NutritionPlan? ReplacesNutritionPlan { get; set; }
    public ICollection<NutritionPlan> ReplacedByPlans { get; set; } = new List<NutritionPlan>();
    public DateOnly StartDate { get; set; }
    public DateOnly? EndDate { get; set; }
    public NutritionPlanStatus Status { get; set; } = NutritionPlanStatus.Draft;
    public decimal TargetCalories { get; set; }
    public decimal ProteinGrams { get; set; }
    public decimal FatGrams { get; set; }
    public decimal CarbohydrateGrams { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<Meal> Meals { get; set; } = new List<Meal>();
}
