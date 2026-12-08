using System.Text.Json.Serialization;

namespace Muscles_Hub.Models.Enums;

/// <summary>
/// Status of a Trainee complaint.
/// Stored as string in database: "Submitted", "UnderReview", "Resolved", "Rejected".
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum ComplaintStatus
{
    Submitted,
    UnderReview,
    Resolved,
    Rejected
}
