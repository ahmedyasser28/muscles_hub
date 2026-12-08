namespace Muscles_Hub.Models;

public class PlanExerciseSet
{
    public int Id { get; set; }

    public int PlanExerciseId { get; set; }
    public PlanExercise PlanExercise { get; set; } = null!;

    public int SetNumber { get; set; }
    public int TargetMinReps { get; set; }
    public int TargetMaxReps { get; set; }
    public decimal TargetWeightKg { get; set; }

    public ICollection<ExercisePerformance> ExercisePerformances { get; set; } = new List<ExercisePerformance>();
}
