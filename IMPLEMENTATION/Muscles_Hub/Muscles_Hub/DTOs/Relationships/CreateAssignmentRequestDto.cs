using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Relationships;

public class CreateAssignmentRequestDto
{
    [Required]
    public int CoachId { get; set; }

    [MaxLength(1000)]
    public string? Notes { get; set; }
}
