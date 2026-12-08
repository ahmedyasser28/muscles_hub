using Microsoft.AspNetCore.Identity;

namespace Muscles_Hub.Models;

public class ApplicationUser : IdentityUser<int>
{
    public string FullName { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    // Navigation properties
    public ICollection<CoachingPlan> CoachedPlans { get; set; } = new List<CoachingPlan>();
    public ICollection<CoachingPlan> TraineePlans { get; set; } = new List<CoachingPlan>();
    public ICollection<Exercise> Exercises { get; set; } = new List<Exercise>();
    public ICollection<WorkoutSession> WorkoutSessions { get; set; } = new List<WorkoutSession>();
}



