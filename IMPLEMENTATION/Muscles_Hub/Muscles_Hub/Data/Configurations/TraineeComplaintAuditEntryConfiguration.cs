using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data.Configurations;

public sealed class TraineeComplaintAuditEntryConfiguration : IEntityTypeConfiguration<TraineeComplaintAuditEntry>
{
    public void Configure(EntityTypeBuilder<TraineeComplaintAuditEntry> b)
    {
        b.ToTable("TraineeComplaintAuditEntries");
        b.HasKey(x => x.Id);

        b.Property(x => x.ActorRole).HasMaxLength(50).IsRequired();

        b.Property(x => x.PreviousStatus)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired(false);

        b.Property(x => x.NewStatus)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.ActionType)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        b.Property(x => x.ResolutionNotes).HasMaxLength(2000);
        b.Property(x => x.TimestampUtc).IsRequired();

        b.HasIndex(x => new { x.ComplaintId, x.TimestampUtc })
            .HasDatabaseName("IX_TraineeComplaintAuditEntries_Complaint_Time");

        b.HasOne(x => x.Complaint)
            .WithMany(c => c.AuditEntries)
            .HasForeignKey(x => x.ComplaintId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(x => x.Actor)
            .WithMany()
            .HasForeignKey(x => x.ActorId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
