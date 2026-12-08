using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public class WorkoutSessionConfiguration : IEntityTypeConfiguration<WorkoutSession>
{
    public void Configure(EntityTypeBuilder<WorkoutSession> builder)
    {
        builder.HasKey(ws => ws.Id);

        builder.Property(ws => ws.StartedAtUtc)
            .IsRequired();

        builder.Property(ws => ws.Status)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        // Foreign keys with Restrict delete behavior
        builder.HasOne(ws => ws.CoachingPlan)
            .WithMany(cp => cp.WorkoutSessions)
            .HasForeignKey(ws => ws.CoachingPlanId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(ws => ws.PlanDay)
            .WithMany(pd => pd.WorkoutSessions)
            .HasForeignKey(ws => ws.PlanDayId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(ws => ws.Trainee)
            .WithMany(u => u.WorkoutSessions)
            .HasForeignKey(ws => ws.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
