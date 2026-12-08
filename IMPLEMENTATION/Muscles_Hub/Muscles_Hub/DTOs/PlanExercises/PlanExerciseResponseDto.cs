namespace Muscles_Hub.DTOs.PlanExercises;

public class PlanExerciseResponseDto
{
    public int Id { get; set; }
    public int PlanDayId { get; set; }
    public int ExerciseId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public List<PlanExerciseSetResponseDto> Sets { get; set; } = new();
    public int Order { get; set; }
}
