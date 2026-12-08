using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class CoachingPlanConfiguration : IEntityTypeConfiguration<CoachingPlan>
{
    public void Configure(EntityTypeBuilder<CoachingPlan> builder)
    {
        builder.HasKey(p => p.Id);

        builder.Property(p => p.Name)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(p => p.Description)
            .HasMaxLength(1000);

        builder.Property(p => p.StartDate)
            .IsRequired();

        builder.Property(p => p.EndDate)
            .IsRequired();

        builder.Property(p => p.Status)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(p => p.CreatedAtUtc)
            .IsRequired();

        // Foreign keys and relationships with Restrict delete behavior
        builder.HasOne(p => p.Coach)
            .WithMany(u => u.CoachedPlans)
            .HasForeignKey(p => p.CoachId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(p => p.Trainee)
            .WithMany(u => u.TraineePlans)
            .HasForeignKey(p => p.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
