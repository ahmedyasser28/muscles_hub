using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Exercises;

public class CreateExerciseDto
{
    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Description { get; set; }
}
