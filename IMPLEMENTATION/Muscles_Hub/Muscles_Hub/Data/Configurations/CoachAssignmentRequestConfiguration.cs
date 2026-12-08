using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public sealed class CoachAssignmentRequestConfiguration : IEntityTypeConfiguration<CoachAssignmentRequest>
{
    public void Configure(EntityTypeBuilder<CoachAssignmentRequest> b)
    {
        b.ToTable("CoachAssignmentRequests");
        b.HasKey(x => x.Id);

        b.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.RequestType)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.Notes).HasMaxLength(1000);
        b.Property(x => x.RejectionReason).HasMaxLength(500);
        b.Property(x => x.CreatedAtUtc).IsRequired();

        // RowVersion concurrency token
        b.Property(x => x.RowVersion).IsRowVersion();

        // Filtered unique index: at most ONE Pending request per Trainee
        b.HasIndex(x => x.TraineeId)
            .HasDatabaseName("IX_CoachAssignmentRequests_PendingTrainee")
            .HasFilter("[Status] = N'Pending'")
            .IsUnique();

        b.HasIndex(x => x.TraineeId)
            .HasDatabaseName("IX_CoachAssignmentRequests_TraineeId");

        b.HasIndex(x => new { x.CoachId, x.Status })
            .HasDatabaseName("IX_CoachAssignmentRequests_Coach_Status");

        b.HasOne(x => x.Coach)
            .WithMany()
            .HasForeignKey(x => x.CoachId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Trainee)
            .WithMany()
            .HasForeignKey(x => x.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.CurrentCoach)
            .WithMany()
            .HasForeignKey(x => x.CurrentCoachId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
