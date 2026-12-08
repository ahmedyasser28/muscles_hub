using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class WorkoutSession
{
    public int Id { get; set; }
    
    public int CoachingPlanId { get; set; }
    public CoachingPlan CoachingPlan { get; set; } = null!;
    
    public int PlanDayId { get; set; }
    public PlanDay PlanDay { get; set; } = null!;
    
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    
    public DateTime StartedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime? CompletedAtUtc { get; set; }
    public SessionStatus Status { get; set; } = SessionStatus.InProgress;

    // Navigation properties
    public ICollection<ExercisePerformance> ExercisePerformances { get; set; } = new List<ExercisePerformance>();
}
