using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Sessions;

public class StartWorkoutSessionDto
{
    [Required]
    public int PlanDayId { get; set; }
}
