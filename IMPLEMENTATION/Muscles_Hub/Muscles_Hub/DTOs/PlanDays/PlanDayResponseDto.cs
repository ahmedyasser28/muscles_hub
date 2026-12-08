using Muscles_Hub.DTOs.PlanExercises;

namespace Muscles_Hub.DTOs.PlanDays;

public class PlanDayResponseDto
{
    public int Id { get; set; }
    public int CoachingPlanId { get; set; }
    public string Name { get; set; } = string.Empty;
    public int Order { get; set; }
    public int SessionsPerWeek { get; set; }
    public List<PlanExerciseResponseDto> PlanExercises { get; set; } = new();
}
