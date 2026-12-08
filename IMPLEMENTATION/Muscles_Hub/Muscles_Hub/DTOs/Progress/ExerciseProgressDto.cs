namespace Muscles_Hub.DTOs.Progress;

public class ExerciseProgressDto
{
    public int ExerciseId { get; set; }
    public string ExerciseName { get; set; } = string.Empty;
    public decimal MaxWeightKg { get; set; }
    public int TotalRepsCompleted { get; set; }
    public int TotalSetsCompleted { get; set; }
}
