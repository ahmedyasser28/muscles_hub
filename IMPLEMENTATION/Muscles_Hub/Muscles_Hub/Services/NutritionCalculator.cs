namespace Muscles_Hub.Services;

public sealed record NutritionCalculationValues(decimal TdeeKcal, decimal TargetCalories, decimal ProteinGrams,
    decimal FatGrams, decimal CarbohydrateGrams);

/// <summary>Pure nutrition formulas. Policy validation and persistence are handled by NutritionService.</summary>
public static class NutritionCalculator
{
    public static NutritionCalculationValues Calculate(decimal weightKg, decimal deviceBmrKcal, decimal activityFactor,
        decimal goalAdjustmentPercent, decimal proteinFactorGPerKg, decimal fatFactorGPerKg)
    {
        if (weightKg <= 0) throw new ArgumentOutOfRangeException(nameof(weightKg), "Weight must be positive.");
        if (deviceBmrKcal <= 0) throw new ArgumentOutOfRangeException(nameof(deviceBmrKcal), "Device-reported BMR must be positive.");
        var tdee = deviceBmrKcal * activityFactor;
        var calories = tdee * (1m + goalAdjustmentPercent / 100m);
        var protein = weightKg * proteinFactorGPerKg;
        var fat = weightKg * fatFactorGPerKg;
        var carbs = (calories - 4m * protein - 9m * fat) / 4m;
        if (calories <= 0) throw new ArgumentException("Calculated target calories must be positive.");
        if (carbs < 0) throw new ArgumentException("Calculated carbohydrates are negative; adjust the inputs. Values are not clamped.");
        return new(tdee, calories, protein, fat, carbs);
    }

    public static decimal RoundTarget(decimal value) => decimal.Round(value, 0, MidpointRounding.AwayFromZero);
}
