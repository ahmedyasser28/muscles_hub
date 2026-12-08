namespace Muscles_Hub.Models;

public class FoodIntakeLog
{
    public int Id { get; set; }
    public int FoodIntakeMealId { get; set; }
    public FoodIntakeMeal FoodIntakeMeal { get; set; } = null!;
    public string FoodNameSnapshot { get; set; } = string.Empty;
    public decimal Quantity { get; set; }
    public string Unit { get; set; } = string.Empty;
    public decimal? Calories { get; set; }
    public decimal ProteinGrams { get; set; }
    public decimal CarbohydrateGrams { get; set; }
    public decimal FatGrams { get; set; }
}
