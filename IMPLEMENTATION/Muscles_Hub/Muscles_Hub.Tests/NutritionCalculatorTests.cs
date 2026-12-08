using Muscles_Hub.Services;

namespace Muscles_Hub.Tests;

public sealed class NutritionCalculatorTests
{
    [Theory]
    [InlineData(1.2, 1800)]
    [InlineData(1.375, 2062.5)]
    [InlineData(1.5, 2250)]
    [InlineData(1.725, 2587.5)]
    [InlineData(1.9, 2850)]
    public void Calculate_UsesDeviceBmrAndActivityFactor(decimal activityFactor, decimal expectedTdee)
    {
        var result = NutritionCalculator.Calculate(70m, 1500m, activityFactor, 0m, 1.5m, 0.8m);
        Assert.Equal(expectedTdee, result.TdeeKcal);
    }

    [Theory]
    [InlineData(-20, 1800)]
    [InlineData(0, 2250)]
    [InlineData(10, 2475)]
    public void Calculate_AppliesDeficitMaintenanceAndSurplus(decimal adjustment, decimal expectedCalories)
    {
        var result = NutritionCalculator.Calculate(70m, 1500m, 1.5m, adjustment, 1.5m, 0.8m);
        Assert.Equal(expectedCalories, result.TargetCalories);
    }

    [Fact]
    public void Calculate_ComputesMacrosFromWeightAndFactors()
    {
        var result = NutritionCalculator.Calculate(70m, 1500m, 1.5m, 0m, 1.6m, 0.7m);
        Assert.Equal(112m, result.ProteinGrams);
        Assert.Equal(49m, result.FatGrams);
        Assert.Equal(340.25m, result.CarbohydrateGrams);
    }

    [Fact]
    public void RoundTarget_UsesMidpointAwayFromZero()
    {
        Assert.Equal(2m, NutritionCalculator.RoundTarget(1.5m));
        Assert.Equal(-2m, NutritionCalculator.RoundTarget(-1.5m));
    }

    [Fact]
    public void Calculate_RejectsNegativeCarbohydratesWithoutClamping()
    {
        var ex = Assert.Throws<ArgumentException>(() => NutritionCalculator.Calculate(80m, 1200m, 1.2m, -20m, 3m, 2m));
        Assert.Contains("negative", ex.Message);
    }

    [Fact]
    public void Calculate_RejectsNonpositiveTargetCalories()
    {
        var ex = Assert.Throws<ArgumentException>(() => NutritionCalculator.Calculate(70m, 1500m, 1.2m, -100m, 1m, 0.3m));
        Assert.Contains("positive", ex.Message);
    }

    [Fact]
    public void Calculate_RejectsMissingDeviceBmr()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => NutritionCalculator.Calculate(70m, 0m, 1.5m, 0m, 1.5m, 0.8m));
    }

}
