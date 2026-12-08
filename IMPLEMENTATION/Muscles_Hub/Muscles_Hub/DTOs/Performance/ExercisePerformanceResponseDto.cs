namespace Muscles_Hub.DTOs.Performance;

public class ExercisePerformanceResponseDto
{
    public int Id { get; set; }
    public int WorkoutSessionId { get; set; }
    public int PlanExerciseSetId { get; set; }
    public int PlanExerciseId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public int SetNumber { get; set; }
    public int ActualReps { get; set; }
    public decimal ActualWeightKg { get; set; }
}
