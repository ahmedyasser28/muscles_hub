using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Plans;

public class CoachingPlanResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int CoachId { get; set; }
    public string CoachName { get; set; } = string.Empty;
    public int TraineeId { get; set; }
    public string TraineeName { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public PlanStatus Status { get; set; }
    public DateTime CreatedAtUtc { get; set; }
    public int DaysCount { get; set; }
}
