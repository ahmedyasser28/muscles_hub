namespace Muscles_Hub.DTOs.Relationships;

public class CoachDirectoryDto
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Specialty { get; set; }
    public string? Bio { get; set; }
    public int ActiveAthletesCount { get; set; }
    public bool IsAvailable => ActiveAthletesCount < MaxCapacity;
    public int MaxCapacity { get; set; } = 30;
}
