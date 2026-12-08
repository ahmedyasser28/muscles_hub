using System.ComponentModel.DataAnnotations;

namespace Muscles_Hub.DTOs.Auth;

public class RegisterTraineeDto
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    [MinLength(6)]
    public string Password { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;
}
