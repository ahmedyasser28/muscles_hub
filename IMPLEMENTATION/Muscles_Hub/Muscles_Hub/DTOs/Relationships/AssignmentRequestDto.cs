using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Relationships;

public class AssignmentRequestDto
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public string TraineeName { get; set; } = string.Empty;
    public string TraineeEmail { get; set; } = string.Empty;
    public int CoachId { get; set; }
    public string CoachName { get; set; } = string.Empty;
    public string CoachEmail { get; set; } = string.Empty;
    public AssignmentRequestType RequestType { get; set; }
    public int? CurrentCoachId { get; set; }
    public string? CurrentCoachName { get; set; }
    public AssignmentRequestStatus Status { get; set; }
    public string? Notes { get; set; }
    public string? RejectionReason { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? RespondedAtUtc { get; set; }
    public byte[] RowVersion { get; set; } = Array.Empty<byte>();
}
