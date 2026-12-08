using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.PlanDays;

public class CreatePlanDayDto
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Order must be a positive integer.")]
    public int Order { get; set; }

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "SessionsPerWeek must be a positive integer.")]
    public int SessionsPerWeek { get; set; }
}
