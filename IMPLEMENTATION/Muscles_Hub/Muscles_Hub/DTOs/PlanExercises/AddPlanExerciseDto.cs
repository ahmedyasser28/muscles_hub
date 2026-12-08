using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.PlanExercises;

public class AddPlanExerciseDto
{
    [Required]
    public int ExerciseId { get; set; }

    [Required]
    [MinLength(1, ErrorMessage = "At least one prescribed set is required.")]
    public List<PlanExerciseSetDto> Sets { get; set; } = new();

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Order must be a positive integer.")]
    public int Order { get; set; }
}
