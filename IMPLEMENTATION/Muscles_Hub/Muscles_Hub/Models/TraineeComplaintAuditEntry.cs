using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class TraineeComplaintAuditEntry
{
    /// <summary>Primary Key</summary>
    public int Id { get; set; }

    /// <summary>Foreign Key to Parent TraineeComplaint</summary>
    public int ComplaintId { get; set; }
    public TraineeComplaint Complaint { get; set; } = null!;

    /// <summary>Foreign Key to ApplicationUser who performed the action</summary>
    public int ActorId { get; set; }
    public ApplicationUser Actor { get; set; } = null!;

    /// <summary>Role of the actor at time of action (e.g. "Admin", "Trainee")</summary>
    public string ActorRole { get; set; } = string.Empty;

    /// <summary>Previous status prior to transition; NULL on initial Submission</summary>
    public ComplaintStatus? PreviousStatus { get; set; }

    /// <summary>New status after transition</summary>
    public ComplaintStatus NewStatus { get; set; }

    /// <summary>Action Type: Submission, StatusUpdate, ResolutionAdded, Reopened</summary>
    public ComplaintActionType ActionType { get; set; }

    /// <summary>Resolution notes, administrative rationale, or reopening reason</summary>
    public string? ResolutionNotes { get; set; }

    /// <summary>Exact timestamp of action in UTC</summary>
    public DateTime TimestampUtc { get; set; } = DateTime.UtcNow;
}
