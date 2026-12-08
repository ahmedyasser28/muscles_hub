using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class ExercisePerformanceConfiguration : IEntityTypeConfiguration<ExercisePerformance>
{
    public void Configure(EntityTypeBuilder<ExercisePerformance> builder)
    {
        builder.HasKey(ep => ep.Id);

        builder.Property(ep => ep.ActualReps)
            .IsRequired();

        builder.Property(ep => ep.ActualWeightKg)
            .HasPrecision(7, 2)
            .IsRequired();

        // Foreign keys with Restrict delete behavior
        builder.HasOne(ep => ep.WorkoutSession)
            .WithMany(ws => ws.ExercisePerformances)
            .HasForeignKey(ep => ep.WorkoutSessionId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(ep => ep.PlanExerciseSet)
            .WithMany(set => set.ExercisePerformances)
            .HasForeignKey(ep => ep.PlanExerciseSetId)
            .OnDelete(DeleteBehavior.Restrict);

        // A prescribed set can be recorded at most once per workout session.
        builder.HasIndex(ep => new { ep.WorkoutSessionId, ep.PlanExerciseSetId })
            .IsUnique();
    }
}
