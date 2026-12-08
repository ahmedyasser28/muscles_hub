namespace Muscles_Hub.Models;

public class Meal
{
    public int Id { get; set; }
    public int NutritionPlanId { get; set; }
    public NutritionPlan NutritionPlan { get; set; } = null!;
    public string Name { get; set; } = string.Empty;
    public string? TimeLabel { get; set; }
    public string? Notes { get; set; }
    public int SortOrder { get; set; }
    public ICollection<MealFood> Foods { get; set; } = new List<MealFood>();
}
