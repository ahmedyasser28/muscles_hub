namespace Muscles_Hub.Models;

public class TraineeProfile
{
    public int Id { get; set; }
    public int TraineeId { get; set; }
    public ApplicationUser Trainee { get; set; } = null!;
    public DateOnly DateOfBirth { get; set; }
    public decimal HeightCm { get; set; }
    public string? SexCategory { get; set; }
    public string TimeZoneId { get; set; } = "UTC";
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAtUtc { get; set; } = DateTime.UtcNow;
}
