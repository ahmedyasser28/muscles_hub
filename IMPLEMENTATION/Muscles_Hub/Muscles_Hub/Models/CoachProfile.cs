namespace Muscles_Hub.Models;

public class CoachProfile
{
    public int Id { get; set; }
    public int CoachId { get; set; }
    public ApplicationUser Coach { get; set; } = null!;
    public string? ProfessionalTitle { get; set; }
    public string? Bio { get; set; }
    public string? Qualifications { get; set; }
    public string? Specialties { get; set; }
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
