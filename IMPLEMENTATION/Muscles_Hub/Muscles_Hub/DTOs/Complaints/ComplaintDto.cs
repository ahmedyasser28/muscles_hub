using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Complaints;

public class ComplaintDto
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public string TraineeName { get; set; } = string.Empty;
    public string TraineeEmail { get; set; } = string.Empty;
    public int CoachId { get; set; }
    public string CoachName { get; set; } = string.Empty;
    public string CoachEmail { get; set; } = string.Empty;
    public int? RelationshipId { get; set; }
    public string Subject { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public ComplaintStatus Status { get; set; }
    public string? AdminResolution { get; set; }
    public int? ResolvedByAdminId { get; set; }
    public string? ResolvedByAdminName { get; set; }
    public DateTime? ResolvedAtUtc { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
    public List<ComplaintAuditEntryDto> AuditEntries { get; set; } = new();
}
