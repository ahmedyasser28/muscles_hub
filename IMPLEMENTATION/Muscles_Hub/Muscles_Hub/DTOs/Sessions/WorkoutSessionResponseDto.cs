using Muscles_Hub.DTOs.Performance;
using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Sessions;

public class WorkoutSessionResponseDto
{
    public int Id { get; set; }
    public int CoachingPlanId { get; set; }
    public int PlanDayId { get; set; }
    public string PlanDayName { get; set; } = string.Empty;
    public int TraineeId { get; set; }
    public DateTime StartedAtUtc { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    public SessionStatus Status { get; set; }
    public List<ExercisePerformanceResponseDto> Performances { get; set; } = new();
}
