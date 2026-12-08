namespace Muscles_Hub.DTOs.Progress;

public class ProgressSummaryDto
{
    public int TraineeId { get; set; }
    public string TraineeName { get; set; } = string.Empty;
    public int TotalSessionsCompleted { get; set; }
    public int ActivePlansCount { get; set; }
    public DateTime? LastSessionDateUtc { get; set; }
}
