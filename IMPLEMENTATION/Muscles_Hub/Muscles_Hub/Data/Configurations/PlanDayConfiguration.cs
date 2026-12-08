using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class PlanDayConfiguration : IEntityTypeConfiguration<PlanDay>
{
    public void Configure(EntityTypeBuilder<PlanDay> builder)
    {
        builder.HasKey(d => d.Id);

        builder.Property(d => d.Name)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(d => d.Order)
            .IsRequired();

        builder.Property(d => d.SessionsPerWeek)
            .IsRequired();

        builder.ToTable(table => table.HasCheckConstraint(
            "CK_PlanDays_SessionsPerWeek_Positive", "[SessionsPerWeek] > 0"));

        // Belongs to CoachingPlan with Restrict delete behavior
        builder.HasOne(d => d.CoachingPlan)
            .WithMany(p => p.PlanDays)
            .HasForeignKey(d => d.CoachingPlanId)
            .OnDelete(DeleteBehavior.Restrict);

        // Unique index: (CoachingPlanId, Order)
        builder.HasIndex(d => new { d.CoachingPlanId, d.Order })
            .IsUnique();
    }
}
