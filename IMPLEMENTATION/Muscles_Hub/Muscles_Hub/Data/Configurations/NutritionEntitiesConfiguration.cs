using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public sealed class TraineeProfileConfiguration : IEntityTypeConfiguration<TraineeProfile>
{
    public void Configure(EntityTypeBuilder<TraineeProfile> b)
    {
        b.ToTable("TraineeProfiles", t => t.HasCheckConstraint("CK_TraineeProfiles_HeightCm", "[HeightCm] > 0"));
        b.HasKey(x => x.Id);
        b.HasIndex(x => x.TraineeId).IsUnique();
        b.Property(x => x.HeightCm).HasPrecision(5, 2);
        b.Property(x => x.SexCategory).HasMaxLength(30);
        b.Property(x => x.TimeZoneId).HasMaxLength(100).IsRequired().HasDefaultValue("UTC");
        b.HasOne(x => x.Trainee).WithOne().HasForeignKey<TraineeProfile>(x => x.TraineeId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class CoachProfileConfiguration : IEntityTypeConfiguration<CoachProfile>
{
    public void Configure(EntityTypeBuilder<CoachProfile> b)
    {
        b.ToTable("CoachProfiles");
        b.HasKey(x => x.Id);
        b.HasIndex(x => x.CoachId).IsUnique();
        b.Property(x => x.ProfessionalTitle).HasMaxLength(120);
        b.Property(x => x.Bio).HasMaxLength(2000);
        b.Property(x => x.Qualifications).HasMaxLength(2000);
        b.Property(x => x.Specialties).HasMaxLength(1000);
        b.HasOne(x => x.Coach).WithOne().HasForeignKey<CoachProfile>(x => x.CoachId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class InBodyAssessmentConfiguration : IEntityTypeConfiguration<InBodyAssessment>
{
    public void Configure(EntityTypeBuilder<InBodyAssessment> b)
    {
        b.ToTable("InBodyAssessments", t => t.HasCheckConstraint("CK_InBodyAssessments_WeightKg", "[WeightKg] > 0"));
        b.HasKey(x => x.Id);
        b.HasAlternateKey(x => new { x.Id, x.TraineeId });
        b.HasIndex(x => new { x.TraineeId, x.MeasuredAtUtc });
        b.Property(x => x.WeightKg).HasPrecision(7, 2);
        b.Property(x => x.BodyFatPercentage).HasPrecision(5, 2);
        b.Property(x => x.FatMassKg).HasPrecision(7, 2);
        b.Property(x => x.SkeletalMuscleMassKg).HasPrecision(7, 2);
        b.Property(x => x.Bmi).HasPrecision(5, 2);
        b.Property(x => x.VisceralFatScore).HasPrecision(6, 2);
        b.Property(x => x.TotalBodyWaterKg).HasPrecision(7, 2);
        b.Property(x => x.DeviceReportedBmrKcal).HasPrecision(8, 2);
        b.HasOne(x => x.Trainee).WithMany().HasForeignKey(x => x.TraineeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.RecordedByCoach).WithMany().HasForeignKey(x => x.RecordedByCoachId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class NutritionCalculationConfiguration : IEntityTypeConfiguration<NutritionCalculation>
{
    public void Configure(EntityTypeBuilder<NutritionCalculation> b)
    {
        b.ToTable("NutritionCalculations", t =>
        {
            t.HasCheckConstraint("CK_NutritionCalculations_PositiveOutputs", "[WeightKg] > 0 AND [DeviceReportedBmrKcal] > 0 AND [TdeeKcal] > 0 AND [TargetCalories] > 0 AND [ProteinGrams] >= 0 AND [FatGrams] >= 0 AND [CarbohydrateGrams] >= 0");
            t.HasCheckConstraint("CK_NutritionCalculations_Confirmation", "([IsConfirmed] = 0 AND [ConfirmedByCoachId] IS NULL AND [ConfirmedAtUtc] IS NULL) OR ([IsConfirmed] = 1 AND [ConfirmedByCoachId] IS NOT NULL AND [ConfirmedAtUtc] IS NOT NULL)");
            t.HasCheckConstraint("CK_NutritionCalculations_AssessmentSnapshot", "([InBodyAssessmentId] IS NULL AND [InBodyAssessmentMeasuredAtUtc] IS NULL) OR ([InBodyAssessmentId] IS NOT NULL AND [InBodyAssessmentMeasuredAtUtc] IS NOT NULL)");
        });
        b.HasKey(x => x.Id);
        b.HasAlternateKey(x => new { x.Id, x.TraineeId });
        b.HasIndex(x => new { x.TraineeId, x.CalculatedAtUtc });
        b.Property(x => x.WeightKg).HasPrecision(7, 2);
        b.Property(x => x.DeviceReportedBmrKcal).HasPrecision(8, 2);
        b.Property(x => x.ActivityFactor).HasPrecision(4, 3);
        b.Property(x => x.GoalAdjustmentPercent).HasPrecision(6, 2);
        b.Property(x => x.ProteinFactorGPerKg).HasPrecision(5, 2);
        b.Property(x => x.FatFactorGPerKg).HasPrecision(5, 2);
        b.Property(x => x.TdeeKcal).HasPrecision(9, 2);
        b.Property(x => x.TargetCalories).HasPrecision(9, 2);
        b.Property(x => x.ProteinGrams).HasPrecision(8, 2);
        b.Property(x => x.FatGrams).HasPrecision(8, 2);
        b.Property(x => x.CarbohydrateGrams).HasPrecision(8, 2);
        b.Property(x => x.MethodVersion).HasMaxLength(80).IsRequired();
        b.HasOne(x => x.Trainee).WithMany().HasForeignKey(x => x.TraineeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Coach).WithMany().HasForeignKey(x => x.CoachId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.ConfirmedByCoach).WithMany().HasForeignKey(x => x.ConfirmedByCoachId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.InBodyAssessment).WithMany().HasForeignKey(x => new { x.InBodyAssessmentId, x.TraineeId }).HasPrincipalKey(x => new { x.Id, x.TraineeId }).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class NutritionPlanConfiguration : IEntityTypeConfiguration<NutritionPlan>
{
    public void Configure(EntityTypeBuilder<NutritionPlan> b)
    {
        b.ToTable("NutritionPlans", t =>
        {
            t.HasCheckConstraint("CK_NutritionPlans_DateRange", "[EndDate] IS NULL OR [EndDate] >= [StartDate]");
            t.HasCheckConstraint("CK_NutritionPlans_Targets", "[TargetCalories] > 0 AND [ProteinGrams] >= 0 AND [FatGrams] >= 0 AND [CarbohydrateGrams] >= 0");
        });
        b.HasKey(x => x.Id);
        b.HasAlternateKey(x => new { x.Id, x.TraineeId });
        b.HasIndex(x => new { x.TraineeId, x.Status }).HasFilter("[Status] = N'Active'").IsUnique();
        b.HasIndex(x => x.ReplacesNutritionPlanId);
        b.Property(x => x.Status).HasConversion<string>().HasMaxLength(20).IsRequired();
        b.Property(x => x.TargetCalories).HasPrecision(9, 2);
        b.Property(x => x.ProteinGrams).HasPrecision(8, 2);
        b.Property(x => x.FatGrams).HasPrecision(8, 2);
        b.Property(x => x.CarbohydrateGrams).HasPrecision(8, 2);
        b.HasOne(x => x.Trainee).WithMany().HasForeignKey(x => x.TraineeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.Coach).WithMany().HasForeignKey(x => x.CoachId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.NutritionCalculation).WithMany().HasForeignKey(x => new { x.NutritionCalculationId, x.TraineeId }).HasPrincipalKey(x => new { x.Id, x.TraineeId }).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.ReplacesNutritionPlan).WithMany(x => x.ReplacedByPlans).HasForeignKey(x => x.ReplacesNutritionPlanId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class MealConfiguration : IEntityTypeConfiguration<Meal>
{
    public void Configure(EntityTypeBuilder<Meal> b)
    {
        b.ToTable("Meals", t => t.HasCheckConstraint("CK_Meals_SortOrder", "[SortOrder] >= 0"));
        b.HasKey(x => x.Id);
        b.HasIndex(x => new { x.NutritionPlanId, x.SortOrder }).IsUnique();
        b.Property(x => x.Name).HasMaxLength(120).IsRequired();
        b.Property(x => x.TimeLabel).HasMaxLength(60);
        b.Property(x => x.Notes).HasMaxLength(1000);
        b.HasOne(x => x.NutritionPlan).WithMany(x => x.Meals).HasForeignKey(x => x.NutritionPlanId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class MealFoodConfiguration : IEntityTypeConfiguration<MealFood>
{
    public void Configure(EntityTypeBuilder<MealFood> b)
    {
        b.ToTable("MealFoods", t => t.HasCheckConstraint("CK_MealFoods_NutritionValues", "[Quantity] > 0 AND [Calories] >= 0 AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0"));
        b.HasKey(x => x.Id);
        b.HasIndex(x => x.MealId);
        b.Property(x => x.FoodName).HasMaxLength(200).IsRequired();
        b.Property(x => x.Quantity).HasPrecision(9, 3);
        b.Property(x => x.Unit).HasMaxLength(40).IsRequired();
        b.Property(x => x.Calories).HasPrecision(9, 2);
        b.Property(x => x.ProteinGrams).HasPrecision(8, 2);
        b.Property(x => x.CarbohydrateGrams).HasPrecision(8, 2);
        b.Property(x => x.FatGrams).HasPrecision(8, 2);
        b.HasOne(x => x.Meal).WithMany(x => x.Foods).HasForeignKey(x => x.MealId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class FoodIntakeMealConfiguration : IEntityTypeConfiguration<FoodIntakeMeal>
{
    public void Configure(EntityTypeBuilder<FoodIntakeMeal> b)
    {
        b.ToTable("FoodIntakeMeals");
        b.HasKey(x => x.Id);
        b.HasIndex(x => new { x.TraineeId, x.ConsumedAtUtc });
        b.Property(x => x.MealNameSnapshot).HasMaxLength(120).IsRequired();
        b.Property(x => x.Notes).HasMaxLength(1000);
        b.HasOne(x => x.Trainee).WithMany().HasForeignKey(x => x.TraineeId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne(x => x.PlannedMeal).WithMany().HasForeignKey(x => x.PlannedMealId).OnDelete(DeleteBehavior.Restrict);
    }
}

public sealed class FoodIntakeLogConfiguration : IEntityTypeConfiguration<FoodIntakeLog>
{
    public void Configure(EntityTypeBuilder<FoodIntakeLog> b)
    {
        b.ToTable("FoodIntakeLogs", t => t.HasCheckConstraint("CK_FoodIntakeLogs_NutritionValues", "[Quantity] > 0 AND ([Calories] IS NULL OR [Calories] >= 0) AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0"));
        b.HasKey(x => x.Id);
        b.HasIndex(x => x.FoodIntakeMealId);
        b.Property(x => x.FoodNameSnapshot).HasMaxLength(200).IsRequired();
        b.Property(x => x.Quantity).HasPrecision(9, 3);
        b.Property(x => x.Unit).HasMaxLength(40).IsRequired();
        b.Property(x => x.Calories).HasPrecision(18, 2).IsRequired(false);
        b.Property(x => x.ProteinGrams).HasPrecision(8, 2);
        b.Property(x => x.CarbohydrateGrams).HasPrecision(8, 2);
        b.Property(x => x.FatGrams).HasPrecision(8, 2);
        b.HasOne(x => x.FoodIntakeMeal).WithMany(x => x.Foods).HasForeignKey(x => x.FoodIntakeMealId).OnDelete(DeleteBehavior.Restrict);
    }
}
