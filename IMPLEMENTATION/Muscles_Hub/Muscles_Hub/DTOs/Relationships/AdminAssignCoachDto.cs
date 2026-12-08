using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Relationships;

public class AdminAssignCoachDto
{
    [Required]
    public int CoachId { get; set; }

    [Required]
    public int TraineeId { get; set; }

    [MaxLength(500)]
    public string? Notes { get; set; }
}
