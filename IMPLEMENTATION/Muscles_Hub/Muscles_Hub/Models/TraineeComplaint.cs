using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class TraineeComplaint
{
    /// <summary>Primary Key</summary>
    public int Id { get; set; }

    /// <summary>Foreign Key to ApplicationUser (Complainant Trainee)</summary>
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;

    /// <summary>Foreign Key to ApplicationUser (Subject Coach)</summary>
    public int CoachId { get; set; }
    public ApplicationUser Coach { get; set; } = null!;

    /// <summary>Foreign Key to CoachTraineeRelationship context (optional)</summary>
    public int? RelationshipId { get; set; }
    public CoachTraineeRelationship? Relationship { get; set; }

    /// <summary>Subject / Summary of grievance (max 200 chars)</summary>
    public string Subject { get; set; } = string.Empty;

    /// <summary>Detailed description of complaint (max 3000 chars)</summary>
    public string Description { get; set; } = string.Empty;

    /// <summary>Status: Submitted, UnderReview, Resolved, Rejected</summary>
    public ComplaintStatus Status { get; set; } = ComplaintStatus.Submitted;

    /// <summary>Administrative resolution notes; populated ONLY when Resolved or Rejected</summary>
    public string? AdminResolution { get; set; }

    /// <summary>Foreign Key to ApplicationUser (Admin who resolved the issue; NULL while Submitted/UnderReview)</summary>
    public int? ResolvedByAdminId { get; set; }
    public ApplicationUser? ResolvedByAdmin { get; set; }

    /// <summary>Timestamp when complaint was resolved or rejected; NULL while Submitted/UnderReview</summary>
    public DateTime? ResolvedAtUtc { get; set; }

    /// <summary>Creation timestamp in UTC</summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Last modification timestamp in UTC</summary>
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Immutable audit entries tracking every lifecycle transition</summary>
    public ICollection<TraineeComplaintAuditEntry> AuditEntries { get; set; } = new List<TraineeComplaintAuditEntry>();
}
