namespace Muscles_Hub.Models;

public class ExercisePerformance
{
    public int Id { get; set; }
    
    public int WorkoutSessionId { get; set; }
    public WorkoutSession WorkoutSession { get; set; } = null!;
    
    public int PlanExerciseSetId { get; set; }
    public PlanExerciseSet PlanExerciseSet { get; set; } = null!;
    public int ActualReps { get; set; }
    public decimal ActualWeightKg { get; set; }
}
