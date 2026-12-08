using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Complaints;

public class ComplaintAuditEntryDto
{
    public int Id { get; set; }
    public int ComplaintId { get; set; }
    public int ActorId { get; set; }
    public string ActorName { get; set; } = string.Empty;
    public string ActorRole { get; set; } = string.Empty;
    public ComplaintStatus? PreviousStatus { get; set; }
    public ComplaintStatus NewStatus { get; set; }
    public ComplaintActionType ActionType { get; set; }
    public string? ResolutionNotes { get; set; }
    public DateTime TimestampUtc { get; set; }
}
