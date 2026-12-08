using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public sealed class TraineeComplaintConfiguration : IEntityTypeConfiguration<TraineeComplaint>
{
    public void Configure(EntityTypeBuilder<TraineeComplaint> b)
    {
        b.ToTable("TraineeComplaints");
        b.HasKey(x => x.Id);

        b.Property(x => x.Subject).HasMaxLength(200).IsRequired();
        b.Property(x => x.Description).HasMaxLength(3000).IsRequired();

        b.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.AdminResolution).HasMaxLength(2000);
        b.Property(x => x.CreatedAtUtc).IsRequired();
        b.Property(x => x.UpdatedAtUtc).IsRequired();

        b.HasIndex(x => new { x.TraineeId, x.Status })
            .HasDatabaseName("IX_TraineeComplaints_Trainee_Status");

        b.HasIndex(x => new { x.CoachId, x.Status })
            .HasDatabaseName("IX_TraineeComplaints_Coach_Status");

        b.HasOne(x => x.Trainee)
            .WithMany()
            .HasForeignKey(x => x.TraineeId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Coach)
            .WithMany()
            .HasForeignKey(x => x.CoachId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.ResolvedByAdmin)
            .WithMany()
            .HasForeignKey(x => x.ResolvedByAdminId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(x => x.Relationship)
            .WithMany(r => r.Complaints)
            .HasForeignKey(x => x.RelationshipId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
