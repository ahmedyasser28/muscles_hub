namespace Muscles_Hub.DTOs.PlanExercises;

public class PlanExerciseSetResponseDto
{
    public int Id { get; set; }
    public int SetNumber { get; set; }
    public int TargetMinReps { get; set; }
    public int TargetMaxReps { get; set; }
    public decimal TargetWeightKg { get; set; }
}
