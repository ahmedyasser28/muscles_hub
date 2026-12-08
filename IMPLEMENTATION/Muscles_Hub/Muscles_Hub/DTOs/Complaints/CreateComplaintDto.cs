using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Complaints;

public class CreateComplaintDto
{
    [Required]
    public int CoachId { get; set; }

    [Required]
    [MaxLength(200)]
    public string Subject { get; set; } = string.Empty;

    [Required]
    [MaxLength(3000)]
    public string Description { get; set; } = string.Empty;
}
