using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public sealed class CoachTraineeRelationshipConfiguration : IEntityTypeConfiguration<CoachTraineeRelationship>
{
    public void Configure(EntityTypeBuilder<CoachTraineeRelationship> b)
    {
        b.ToTable("CoachTraineeRelationships");
        b.HasKey(x => x.Id);

        b.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.TerminationReason).HasMaxLength(500);
        b.Property(x => x.StartedAtUtc).IsRequired();
        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.UpdatedAtUtc).IsRequired();

        // Filtered unique index: at most ONE Active Coach per Trainee
        b.HasIndex(x => x.TraineeId)
            .HasDatabaseName("IX_CoachTraineeRelationships_ActiveTrainee")
            .HasFilter("[Status] = N'Active'")
            .IsUnique();

        b.HasIndex(x => x.TraineeId)
            .HasDatabaseName("IX_CoachTraineeRelationships_TraineeId");

        b.HasIndex(x => new { x.CoachId, x.Status })
            .HasDatabaseName("IX_CoachTraineeRelationships_Coach_Status");

        b.HasOne(x => x.Coach)
            .WithMany()
            .HasForeignKey(x => x.CoachId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Trainee)
            .WithMany()
            .HasForeignKey(x => x.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
