namespace Muscles_Hub.DTOs.Exercises;

public class ExerciseResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int CreatedByCoachId { get; set; }
    public DateTime CreatedAtUtc { get; set; }
}
