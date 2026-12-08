namespace Muscles_Hub.Models;

public class FoodIntakeMeal
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    public int? PlannedMealId { get; set; }
    public Meal? PlannedMeal { get; set; }
    public string MealNameSnapshot { get; set; } = string.Empty;
    public DateTime ConsumedAtUtc { get; set; }
    public string? Notes { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
    public ICollection<FoodIntakeLog> Foods { get; set; } = new List<FoodIntakeLog>();
}
