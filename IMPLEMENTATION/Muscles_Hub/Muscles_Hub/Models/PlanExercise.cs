namespace Muscles_Hub.Models;

public class PlanExercise
{
    public int Id { get; set; }
    
    public int PlanDayId { get; set; }
    public PlanDay PlanDay { get; set; } = null!;
    
    public int ExerciseId { get; set; }
    public Exercise Exercise { get; set; } = null!;
    
    public int Order { get; set; }

    // Navigation properties
    public ICollection<PlanExerciseSet> Sets { get; set; } = new List<PlanExerciseSet>();
}
