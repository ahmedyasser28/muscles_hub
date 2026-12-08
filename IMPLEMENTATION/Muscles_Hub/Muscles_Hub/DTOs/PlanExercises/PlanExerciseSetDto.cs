using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.PlanExercises;

public class PlanExerciseSetDto : IValidatableObject
{
    [Range(1, int.MaxValue, ErrorMessage = "SetNumber must be a positive integer.")]
    public int SetNumber { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "TargetMinReps must be positive.")]
    public int TargetMinReps { get; set; }

    [Range(1, int.MaxValue, ErrorMessage = "TargetMaxReps must be positive.")]
    public int TargetMaxReps { get; set; }

    [Range(typeof(decimal), "0", "1000", ErrorMessage = "TargetWeightKg must be non-negative and no greater than 1000.")]
    public decimal TargetWeightKg { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
        if (TargetMinReps > TargetMaxReps)
        {
            yield return new ValidationResult(
                "TargetMinReps cannot exceed TargetMaxReps.",
                new[] { nameof(TargetMinReps), nameof(TargetMaxReps) });
        }
    }
}
