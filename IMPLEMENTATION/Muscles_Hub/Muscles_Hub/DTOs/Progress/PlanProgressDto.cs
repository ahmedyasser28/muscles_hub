namespace Muscles_Hub.DTOs.Progress;

public class PlanProgressDto
{
    public int CoachingPlanId { get; set; }
    public string PlanName { get; set; } = string.Empty;
    public int TotalDays { get; set; }
    public decimal ExpectedSessions { get; set; }
    public int CompletedSessionsCount { get; set; }
    public decimal SessionsCreditedTowardAdherence { get; set; }
    public int ExtraSessionsCount { get; set; }
    public decimal AdherencePercentage { get; set; }
}
