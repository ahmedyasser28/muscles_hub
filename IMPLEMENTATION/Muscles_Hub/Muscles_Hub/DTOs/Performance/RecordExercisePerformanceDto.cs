using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Performance;

public class RecordExercisePerformanceDto
{
    [Range(1, int.MaxValue, ErrorMessage = "PlanExerciseSetId must be positive.")]
    public int PlanExerciseSetId { get; set; }

    [Required]
    [Range(0, int.MaxValue, ErrorMessage = "ActualReps must be non-negative.")]
    public int ActualReps { get; set; }

    [Required]
    [Range(0.0, 1000.0, ErrorMessage = "ActualWeightKg must be non-negative.")]
    public decimal ActualWeightKg { get; set; }
}
