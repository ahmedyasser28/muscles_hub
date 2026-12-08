using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Relationships;

public class CoachTraineeRelationshipDto
{
    public int Id { get; set; }
    public int CoachId { get; set; }
    public string CoachName { get; set; } = string.Empty;
    public string CoachEmail { get; set; } = string.Empty;
    public int TraineeId { get; set; }
    public string TraineeName { get; set; } = string.Empty;
    public string TraineeEmail { get; set; } = string.Empty;
    public RelationshipStatus Status { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? EndedAtUtc { get; set; }
    public string? TerminationReason { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime UpdatedAtUtc { get; set; }
}
