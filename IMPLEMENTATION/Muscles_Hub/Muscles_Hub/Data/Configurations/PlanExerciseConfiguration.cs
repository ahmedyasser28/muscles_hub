using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class PlanExerciseConfiguration : IEntityTypeConfiguration<PlanExercise>
{
    public void Configure(EntityTypeBuilder<PlanExercise> builder)
    {
        builder.HasKey(pe => pe.Id);

        builder.Property(pe => pe.Order)
            .IsRequired();

        // Foreign keys with Restrict delete behavior
        builder.HasOne(pe => pe.PlanDay)
            .WithMany(d => d.PlanExercises)
            .HasForeignKey(pe => pe.PlanDayId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(pe => pe.Exercise)
            .WithMany(e => e.PlanExercises)
            .HasForeignKey(pe => pe.ExerciseId)
            .OnDelete(DeleteBehavior.Restrict);

        // Unique indexes: (PlanDayId, ExerciseId) and (PlanDayId, Order)
        builder.HasIndex(pe => new { pe.PlanDayId, pe.ExerciseId })
            .IsUnique();

        builder.HasIndex(pe => new { pe.PlanDayId, pe.Order })
            .IsUnique();
    }
}
