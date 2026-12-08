using System.Text.Json.Serialization;

namespace Muscles_Hub.Models.Enums;

/// <summary>
/// Status of a Trainee assignment request.
/// Stored as string in database: "Pending", "Accepted", "Rejected", "Cancelled".
/// </summary>
[JsonConverter(typeof(JsonStringEnumConverter))]
public enum AssignmentRequestStatus
{
    Pending,
    Accepted,
    Rejected,
    Cancelled
}
