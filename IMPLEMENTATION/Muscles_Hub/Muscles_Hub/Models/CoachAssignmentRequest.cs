using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class CoachAssignmentRequest
{
    /// <summary>Primary Key</summary>
    public int Id { get; set; }

    /// <summary>Foreign Key to ApplicationUser (Requesting Trainee)</summary>
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;

    /// <summary>Foreign Key to ApplicationUser (Target Coach)</summary>
    public int CoachId { get; set; }
    public ApplicationUser Coach { get; set; } = null!;

    /// <summary>Request Type: InitialAssignment or CoachChange</summary>
    public AssignmentRequestType RequestType { get; set; } = AssignmentRequestType.InitialAssignment;

    /// <summary>Foreign Key to ApplicationUser (Current Coach being transferred from; NULL if Initial)</summary>
    public int? CurrentCoachId { get; set; }
    public ApplicationUser? CurrentCoach { get; set; }

    /// <summary>Request lifecycle state: Pending, Accepted, Rejected, Cancelled</summary>
    public AssignmentRequestStatus Status { get; set; } = AssignmentRequestStatus.Pending;

    /// <summary>Optional introductory note from Trainee (max 1000 chars)</summary>
    public string? Notes { get; set; }

    /// <summary>Rejection reason provided by Coach (max 500 chars); NULL unless Rejected</summary>
    public string? RejectionReason { get; set; }

    /// <summary>Request creation timestamp in UTC</summary>
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    /// <summary>Timestamp when Coach or Trainee resolved/cancelled the request; NULL while Pending</summary>
    public DateTime? RespondedAtUtc { get; set; }

    /// <summary>RowVersion concurrency token for optimistic locking</summary>
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();
}
