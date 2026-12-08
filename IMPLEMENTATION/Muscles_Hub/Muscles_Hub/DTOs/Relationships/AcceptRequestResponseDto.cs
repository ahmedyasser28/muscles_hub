namespace Muscles_Hub.DTOs.Relationships;

public class AcceptRequestResponseDto
{
    public int RequestId { get; set; }
    public int RelationshipId { get; set; }
    public int CoachId { get; set; }
    public int TraineeId { get; set; }
    public string Status { get; set; } = string.Empty;
}
