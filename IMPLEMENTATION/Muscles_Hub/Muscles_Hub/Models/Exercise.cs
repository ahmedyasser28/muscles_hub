namespace Muscles_Hub.Models;

public class Exercise
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    
    public int CreatedByCoachId { get; set; }
    public ApplicationUser CreatedByCoach { get; set; } = null!;
    
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<PlanExercise> PlanExercises { get; set; } = new List<PlanExercise>();
}
