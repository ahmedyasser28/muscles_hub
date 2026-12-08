using System.ComponentModel.DataAnnotations;
using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.DTOs.Complaints;

public class UpdateComplaintStatusDto
{
    [Required]
    public ComplaintStatus NewStatus { get; set; }

    [MaxLength(2000)]
    public string? ResolutionNotes { get; set; }
}
