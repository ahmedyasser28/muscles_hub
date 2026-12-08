namespace Muscles_Hub.Models;

public class PlanDay
{
    public int Id { get; set; }
    
    public int CoachingPlanId { get; set; }
    public CoachingPlan CoachingPlan { get; set; } = null!;
    
    public string Name { get; set; } = string.Empty;
    public int Order { get; set; }
    public int SessionsPerWeek { get; set; }

    // Navigation properties
    public ICollection<PlanExercise> PlanExercises { get; set; } = new List<PlanExercise>();
    public ICollection<WorkoutSession> WorkoutSessions { get; set; } = new List<WorkoutSession>();
}
