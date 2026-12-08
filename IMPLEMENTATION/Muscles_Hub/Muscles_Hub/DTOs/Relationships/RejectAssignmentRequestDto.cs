using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Relationships;

public class RejectAssignmentRequestDto
{
    [Required]
    [MaxLength(500)]
    public string RejectionReason { get; set; } = string.Empty;
}
