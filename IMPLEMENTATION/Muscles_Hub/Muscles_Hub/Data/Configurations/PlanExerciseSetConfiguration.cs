using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class PlanExerciseSetConfiguration : IEntityTypeConfiguration<PlanExerciseSet>
{
    public void Configure(EntityTypeBuilder<PlanExerciseSet> builder)
    {
        builder.HasKey(set => set.Id);

        builder.Property(set => set.SetNumber).IsRequired();
        builder.Property(set => set.TargetMinReps).IsRequired();
        builder.Property(set => set.TargetMaxReps).IsRequired();
        builder.Property(set => set.TargetWeightKg)
            .HasPrecision(7, 2)
            .IsRequired();

        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_PlanExerciseSets_SetNumber_Positive", "[SetNumber] > 0");
            table.HasCheckConstraint("CK_PlanExerciseSets_TargetMinReps_Positive", "[TargetMinReps] > 0");
            table.HasCheckConstraint("CK_PlanExerciseSets_TargetMaxReps_GteMin", "[TargetMaxReps] >= [TargetMinReps]");
            table.HasCheckConstraint("CK_PlanExerciseSets_TargetWeightKg_NonNegative", "[TargetWeightKg] >= 0");
        });

        builder.HasOne(set => set.PlanExercise)
            .WithMany(exercise => exercise.Sets)
            .HasForeignKey(set => set.PlanExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(set => new { set.PlanExerciseId, set.SetNumber })
            .IsUnique();
    }
}
