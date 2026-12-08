using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Models;

public class CoachingPlan
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    
    public int CoachId { get; set; }
    public ApplicationUser Coach { get; set; } = null!;
    
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public PlanStatus Status { get; set; } = PlanStatus.Draft;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<PlanDay> PlanDays { get; set; } = new List<PlanDay>();
    public ICollection<WorkoutSession> WorkoutSessions { get; set; } = new List<WorkoutSession>();
}
